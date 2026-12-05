import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BULLETS_REQUEST_HASH } from "@/lib/ai/bulletsRequestHash";
import { skills } from "@/fixtures/skills";
import { DEMO_CV_LINES } from "@/lib/demo/data";
import { preparedFileSchema, type PreparedFile } from "@/lib/demo/prepared";
import { checkBullet } from "@/lib/engine/bulletCheck";
import { HAND } from "./demoBulletsHand";

// CR-22, tests first: the file of the prepared bullets (lib/demo/preparedBullets.json). It is written only by `npm run demo:bullets`, which the owner types.
// These tests hold whether it is empty or full: its shape, and every stored bullet against its own pair's CV line AT TEST TIME. The small invented fixture of
// the browser test (e2e/fixtures/demoBullets.json) is held to the same measure, with its one deliberately bad bullet, so the measure is never vacuous.

const readJson = (rel: string): unknown => JSON.parse(readFileSync(join(process.cwd(), rel), "utf8"));
const real = () => preparedFileSchema.parse(readJson("lib/demo/preparedBullets.json"));
const fixture = () => preparedFileSchema.parse(readJson("e2e/fixtures/demoBullets.json"));

const handAd = (title: string, company: string) => HAND.find((a) => a.title === title && a.company === company);

// What is wrong with the pairs of a file: an ad that is not one of the ten, an ad twice, a bullet whose pair is not among the ad's pairs, a line twice.
function pairProblems(file: PreparedFile): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const ad of file.ads) {
    const name = `${ad.title}, ${ad.company}`;
    const hand = handAd(ad.title, ad.company);
    if (!hand || hand.pairs.length === 0) out.push(`${name}: not an ad with a pair`);
    if (seen.has(name)) out.push(`${name}: twice`);
    seen.add(name);
    const lines = new Set<number>();
    for (const b of ad.bullets) {
      if (!hand?.pairs.some(([requirement, line]) => requirement === b.requirement && line === b.line)) out.push(`${name} line ${b.line}: not a pair of this ad`);
      if (lines.has(b.line)) out.push(`${name} line ${b.line}: twice`);
      lines.add(b.line);
    }
  }
  return out;
}

// The checks of today on every stored bullet, each against the one CV line of its own pair.
const checkProblems = (file: PreparedFile): string[] =>
  file.ads.flatMap((ad) =>
    ad.bullets.flatMap((b) => {
      const verdict = checkBullet(b.text, [b.line], { lines: DEMO_CV_LINES, vocabulary: skills });
      return verdict.ok ? [] : [`${ad.title} line ${b.line}: ${verdict.reason}`];
    }),
  );

describe("CR-22: the shape of the prepared file", () => {
  it("DF1: the real file has the shape; its ads are demo ads with their own pairs, once each; every one carries the approved request hash", () => {
    const file = real();
    expect(pairProblems(file)).toEqual([]);
    expect(file.ads.filter((a) => a.requestHash !== BULLETS_REQUEST_HASH)).toEqual([]);
  });

  it("DF2: the shape is strict: nothing missing, nothing extra, a ten-sign hash, a real-looking date, whole line numbers", () => {
    const ad = { title: "T", company: "C", requestHash: "5e3da9fa30", model: "m", date: "2026-12-05", bullets: [{ requirement: "R", line: 3, text: "x y z" }] };
    const ok = (v: unknown) => preparedFileSchema.safeParse(v).success;
    expect(ok({ ads: [] })).toBe(true);
    expect(ok({ ads: [ad] })).toBe(true);
    expect(ok({ ads: [{ ...ad, bullets: [] }] })).toBe(true); // an ad whose call gave nothing the checks accept
    expect(ok({})).toBe(false);
    expect(ok({ ads: [ad], note: "x" })).toBe(false);
    expect(ok({ ads: [{ ...ad, extra: 1 }] })).toBe(false);
    const { model: _model, ...noModel } = ad;
    expect(_model).toBe("m");
    expect(ok({ ads: [noModel] })).toBe(false);
    expect(ok({ ads: [{ ...ad, requestHash: "5e3da9" }] })).toBe(false);
    expect(ok({ ads: [{ ...ad, date: "5 December" }] })).toBe(false);
    expect(ok({ ads: [{ ...ad, bullets: [{ requirement: "R", line: 0, text: "x y z" }] }] })).toBe(false);
    expect(ok({ ads: [{ ...ad, bullets: [{ requirement: "R", line: 3, text: "x y z", pair: 1 }] }] })).toBe(false);
  });
});

describe("CR-22: every stored bullet passes today's checks against its own pair's line", () => {
  it("DF3: the real file: no stored bullet fails", () => {
    expect(checkProblems(real())).toEqual([]);
  });

  it("DF4: the measure bites: of the browser test's invented fixture exactly the one planted claim word fails, and its pairs are all real pairs", () => {
    expect(checkProblems(fixture())).toEqual(["Revenue Analyst line 5: new-claim"]);
    expect(pairProblems(fixture())).toEqual([]);
  });

  it("DF5: the pair measure bites: a wrong line, a wrong requirement, an ad with no pair and an ad twice are each found", () => {
    const ad = { title: "Records Clerk", company: "Marrowby Freight Ltd", requestHash: "5e3da9fa30", model: "m", date: "2026-12-05" };
    const bad: PreparedFile = {
      ads: [
        { ...ad, bullets: [{ requirement: "Excel is required.", line: 3, text: "x" }, { requirement: "SQL is required.", line: 5, text: "x" }] },
        { ...ad, bullets: [] },
        { ...ad, title: "Campaign Analyst", company: "Yarrowdale Games Ltd", bullets: [] },
      ],
    };
    expect(pairProblems(bad)).toEqual([
      "Records Clerk, Marrowby Freight Ltd line 3: not a pair of this ad",
      "Records Clerk, Marrowby Freight Ltd line 5: not a pair of this ad",
      "Records Clerk, Marrowby Freight Ltd: twice",
      "Campaign Analyst, Yarrowdale Games Ltd: not an ad with a pair",
    ]);
  });
});
