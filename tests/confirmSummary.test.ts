import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ConfirmBox from "@/app/ConfirmBox";
import { skills } from "@/fixtures/skills";
import { buildProfile, initialConfirm, type ConfirmState } from "@/lib/cv/profile";
import { fromCv } from "@/lib/engine/fromCv";

// EC-7 part A4: why a name can stand under "Skills found in your CV" and be missing from the "Not in our skill list yet" summary. This describes the
// code as it is (decision D7: only a skill whose name is written in its line is ticked at the start; the summary lists ticked skills only).
//
// HAND-WORKED EXPECTATIONS, on one invented line of 12 names that are in no skill list. The reading returns all 12 with the whole line as the quote.
// Ten names are copied as written. The 6th (3 words) and the 10th (5 words) are returned reworded, so neither is written in the line:
//   line says "brush transfer of underglaze", the reading says "underglaze brush transfer";
//   line says "test tiles and firing logs",   the reading says "test tile and firing log".
//  CS1  as written: 12 kept, 12 unlisted, 12 named, 12 ticked at the start, 12 in the summary.
//  CS2  two reworded: 12 kept; 10 named and 2 inferred; 10 ticked; all 12 are drawn between "Skills found in your CV" and "Add a skill by hand",
//       the 2 after "From your wording, keep only if true"; the summary lists 10 and neither of the 2; the profile keeps 10 unlisted skills and
//       neither of the 2 (so they are NOT in the profile until the person ticks them).
//  CS3  after ticking the 2: summary 12, kept unlisted 12, the 2 marked inferred.

const LINE =
  "Glaze mixing, kiln loading, slab rolling, clay reclaiming, wheel centring, brush transfer of underglaze, bisque sorting, plaster mould casting, wax resist, test tiles and firing logs, foot trimming, sieve cleaning";
const WRITTEN = [
  "Glaze mixing", "kiln loading", "slab rolling", "clay reclaiming", "wheel centring", "brush transfer of underglaze", "bisque sorting",
  "plaster mould casting", "wax resist", "test tiles and firing logs", "foot trimming", "sieve cleaning",
];
const REWORDED = WRITTEN.map((n, i) => (i === 5 ? "underglaze brush transfer" : i === 9 ? "test tile and firing log" : n));
const TWO = ["underglaze brush transfer", "test tile and firing log"];

const read = (names: string[]) => fromCv({ skills: names.map((name) => ({ name, line: 1, quote: LINE })) }, [LINE], skills);

function draw(names: string[], change: (c: ConfirmState) => ConfirmState = (c) => c) {
  const proposals = read(names).skills;
  const confirm = change(initialConfirm(proposals));
  const built = buildProfile([LINE], proposals, confirm, skills);
  const html = renderToStaticMarkup(createElement(ConfirmBox, { proposals, confirm, onChange: () => {}, built }));
  const found = html.slice(html.indexOf("Skills found in your CV"), html.indexOf("Add a skill by hand"));
  const at = html.indexOf("Not in our skill list yet:");
  const summary = html.slice(at, html.indexOf("</ul>", at));
  return { proposals, confirm, built, found, summary };
}
const items = (html: string) => html.split("<li").length - 1;

describe("EC-7 A4: the summary lists ticked skills only", () => {
  it("CS1: names copied as written are all ticked and all in the summary", () => {
    const d = draw(WRITTEN);
    expect(d.proposals).toHaveLength(12);
    expect(d.proposals.filter((p) => !p.listed)).toHaveLength(12);
    expect(d.proposals.filter((p) => p.label === "named")).toHaveLength(12);
    expect(d.confirm.keptIds).toHaveLength(12);
    expect(items(d.summary)).toBe(12);
  });

  it("CS2: two reworded names are drawn under Skills found, unticked, and are missing from the summary and from the profile", () => {
    const d = draw(REWORDED);
    expect(d.proposals).toHaveLength(12);
    expect(d.proposals.filter((p) => p.label === "inferred").map((p) => p.name)).toEqual(TWO);
    expect(d.confirm.keptIds).toHaveLength(10);
    expect(items(d.found)).toBe(12);
    const sub = d.found.indexOf("From your wording, keep only if true");
    expect(sub).toBeGreaterThan(0);
    for (const name of TWO) {
      expect(d.found.indexOf(name)).toBeGreaterThan(sub);
      expect(d.summary).not.toContain(name);
      expect(d.built.unlistedKept?.map((k) => k.name)).not.toContain(name);
    }
    expect(items(d.summary)).toBe(10);
    expect(d.built.unlistedKept).toHaveLength(10);
  });

  it("CS3: ticking the two brings them into the summary and the profile", () => {
    const ids = read(REWORDED).skills.filter((p) => p.label === "inferred").map((p) => p.skillId);
    const d = draw(REWORDED, (c) => ({ ...c, keptIds: [...c.keptIds, ...ids] }));
    expect(items(d.summary)).toBe(12);
    expect(d.built.unlistedKept).toHaveLength(12);
    expect(d.built.unlistedKept?.filter((k) => k.inferred).map((k) => k.name)).toEqual(TWO);
  });
});
