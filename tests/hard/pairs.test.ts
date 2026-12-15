// CR-105: the eight invented hard pairs. Free: no AI, no network. Pairs are named by id (H1..H8) and requirements by id (K1..), never by their words.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ADVICE_ORDER, FIT_ORDER, HARD_PAIRS, type HardPair } from "@/fixtures/hard-cases/pairs";
import { H5_PDF } from "@/scripts/hard/h5Pdf";
import { buildPdf } from "@/scripts/ats/pdfWriter";
import { readPdf } from "@/lib/v2/ats/read";
import { checkPdf } from "@/lib/v2/ats/check";

const pair = (id: string): HardPair => HARD_PAIRS.find((p) => p.id === id)!;
const cvText = (p: HardPair) => p.cvLines.join("\n");
const words = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(" ").filter(Boolean);
const shingles = (t: string, n = 8) => {
  const w = words(t);
  const out = new Set<string>();
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(" "));
  return out;
};
const nonEmptyLines = (t: string) => t.split("\n").filter((l) => l.trim() !== "");

describe("CR-105: the pairs", () => {
  it("P1: eight pairs H1 to H8, ids unique, in the order the round names", () => {
    expect(HARD_PAIRS.map((p) => p.id)).toEqual(["H1", "H2", "H3", "H4", "H5", "H6", "H7", "H8"]);
    expect([...FIT_ORDER].sort()).toEqual(HARD_PAIRS.map((p) => p.id));
    expect([...ADVICE_ORDER].sort()).toEqual(HARD_PAIRS.map((p) => p.id));
  });

  it("P2: every pair fits the app's size limits (8,000 characters for the CV and for the ad)", () => {
    for (const p of HARD_PAIRS) {
      expect(cvText(p).length, `${p.id} CV`).toBeLessThanOrEqual(8000);
      expect(p.adText.length, `${p.id} ad`).toBeLessThanOrEqual(8000);
      expect(p.cvLines.every((l) => l.trim() !== ""), `${p.id} no empty CV line`).toBe(true);
    }
  });

  it("P3: every expected answer has a valid status, a unique id, and its anchor is a word-for-word piece of that pair's ad", () => {
    const ok = ["met", "partly", "missing", "cant_tell"];
    let rows = 0;
    for (const p of HARD_PAIRS) {
      expect(new Set(p.key.map((k) => k.id)).size, `${p.id} unique ids`).toBe(p.key.length);
      for (const k of p.key) {
        rows++;
        expect(ok, `${p.id} ${k.id}`).toContain(k.expect);
        for (const a of k.accept ?? []) {
          expect(ok, `${p.id} ${k.id} accept`).toContain(a);
          expect(a, `${p.id} ${k.id} accept differs from expect`).not.toBe(k.expect);
        }
        expect(p.adText.split("\n").filter((l) => l.includes(k.anchor)).length, `${p.id} ${k.id} anchor in exactly one ad line`).toBe(1);
      }
    }
    expect(rows).toBeGreaterThanOrEqual(46);
  });

  it("P4: the only email address and phone number are the reserved fakes", () => {
    for (const p of HARD_PAIRS) {
      const all = `${cvText(p)}\n${p.adText}`;
      for (const m of all.match(/[\w.+-]+@[\w.-]+/g) ?? []) expect(m, p.id).toBe("jane.sample@example.com");
      for (const m of all.match(/\+\d[\d ]{6,}\d/g) ?? []) expect(m, p.id).toBe("+49 30 0000000");
      expect(/https?:\/\/|www\./i.test(all), `${p.id} no web address`).toBe(false);
    }
  });
});

describe("CR-105 H0: no pair reuses an earlier test pair", () => {
  const skip = new Set(["real-ads", "answer-keys", "private-cvs", "hard-cases"]);
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const full = join(dir, f);
      if (statSync(full).isDirectory()) return skip.has(f) ? [] : walk(full);
      return /\.(ts|json|txt|md)$/.test(f) ? [full] : [];
    });
  const others = [...walk("fixtures"), ...walk("lib/demo"), ...walk("lib/v2/demo"), ...walk("lib/v2/market/demo"), ...walk("lib/v2/interview/demo"), "scripts/ats/fixtures.ts"];

  it("H0a: the other fixtures are really read (the check can fail)", () => {
    expect(others.length).toBeGreaterThan(8);
    expect(others.some((f) => f.includes("synthetic-cvs"))).toBe(true);
  });

  it("H0b: no run of 8 words in a pair appears in any other committed fixture", () => {
    const pairShingles = HARD_PAIRS.map((p) => shingles(`${cvText(p)}\n${p.adText}`));
    for (const f of others) {
      const s = shingles(readFileSync(f, "utf8"));
      pairShingles.forEach((ps, i) => {
        const shared = [...ps].filter((x) => s.has(x));
        expect(shared.length, `${HARD_PAIRS[i].id} shares ${shared.length} run(s) of 8 words with ${f}`).toBe(0);
      });
    }
  });

  it("H0c: no run of 8 words is shared between two of the eight pairs (the same lines would make two pairs one)", () => {
    // the contact line and the name line above it are the same reserved fakes in every pair, so the shared header is left out
    const body = (p: HardPair) => `${p.cvLines.slice(3).join("\n")}\n${p.adText}`;
    const sets = HARD_PAIRS.map((p) => shingles(body(p)));
    for (let i = 0; i < sets.length; i++)
      for (let j = i + 1; j < sets.length; j++) expect([...sets[i]].filter((x) => sets[j].has(x)).length, `${HARD_PAIRS[i].id} and ${HARD_PAIRS[j].id}`).toBe(0);
  });
});

describe("CR-105: each pair is hard in the way it says", () => {
  it("H1: the ad is German, the CV is English", () => {
    const de = /\b(und|die|der|das|sie|wir|mit|für|oder|ein|eine|bei|zu)\b/g;
    expect((pair("H1").adText.toLowerCase().match(de) ?? []).length).toBeGreaterThan(15);
    expect((cvText(pair("H1")).toLowerCase().match(de) ?? []).length).toBe(0);
    expect((cvText(pair("H1")).toLowerCase().match(/\b(the|and|for|with)\b/g) ?? []).length).toBeGreaterThan(2);
  });

  it("H2: the ad is very long (40 or more lines with words)", () => {
    expect(nonEmptyLines(pair("H2").adText).length).toBeGreaterThanOrEqual(40);
  });

  it("H3: a retail career with a product ad (no product job on the CV)", () => {
    const cv = cvText(pair("H3")).toLowerCase();
    expect(/store manager|customers|shift/.test(cv)).toBe(true);
    expect(/product (manager|owner)/.test(cv)).toBe(false);
    expect(/product manager/i.test(pair("H3").adText.split("\n")[0])).toBe(true);
  });

  it("H4: two years with no job between two jobs, and the CV says so", () => {
    const cv = cvText(pair("H4"));
    const m = cv.match(/Career break, (\d{4}) - (\d{4})/);
    expect(m).not.toBeNull();
    expect(Number(m![2]) - Number(m![1])).toBeGreaterThanOrEqual(2);
    expect(cv).toMatch(/Stillwater[^\n]*2018 - 2021/);
    expect(cv).toMatch(/04\/2023 - present/);
  });

  it("H5: the CV is also a PDF in two columns; the file is exactly what the builder writes; the file check flags the reading order", async () => {
    expect(existsSync("fixtures/hard-cases/h5-two-column.pdf")).toBe(true);
    const bytes = new Uint8Array(readFileSync("fixtures/hard-cases/h5-two-column.pdf"));
    expect(Buffer.from(bytes).equals(Buffer.from(buildPdf(H5_PDF)))).toBe(true);
    const report = await checkPdf(await readPdf(bytes));
    expect(report.checks.find((c) => c.id === "order")?.status).not.toBe("pass");
    expect(report.checks.find((c) => c.id === "order")?.status).toBe("problem");
    // the page really holds two columns: runs at two different left edges below the header
    const xs = new Set(H5_PDF[0].runs!.filter((r) => r.y < 740).map((r) => r.x));
    expect(xs.size).toBe(2);
  });

  it("H5b: only the reserved fakes are in the PDF file, and the PDF holds the same CV text as the pair", () => {
    const raw = readFileSync("fixtures/hard-cases/h5-two-column.pdf", "latin1");
    expect([...new Set(raw.match(/[\w.]+@[\w.]+/g))]).toEqual(["jane.sample@example.com"]);
    expect([...new Set(raw.match(/\+\d[\d ]{6,}\d/g))]).toEqual(["+49 30 0000000"]);
    const pdfText = H5_PDF[0].runs!.map((r) => r.text).join(" ");
    for (const l of pair("H5").cvLines.filter((x) => x.length < 45)) expect(pdfText, l).toContain(l);
  });

  it("H6: at least three requirements ask for a number of years with a plus sign", () => {
    expect((pair("H6").adText.match(/\b\d+\+ years/g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(pair("H6").key.filter((k) => /\d\+ years/.test(k.anchor)).length).toBeGreaterThanOrEqual(3);
  });

  it("H7: the CV has one student job and a thesis, and no other job", () => {
    const cv = cvText(pair("H7"));
    expect(cv).toMatch(/student job/);
    expect(cv).toMatch(/Thesis/);
    expect((cv.match(/\b(19|20)\d\d - (19|20)\d\d\b/g) ?? []).length).toBe(1);
  });

  it("H8: the ad is full of buzzwords", () => {
    const buzz = /rockstar|disrupt|synerg|hyper-growth|exponential|superpower|10x|relentless|cutting-edge|radical|unlock|redefine|obsession/gi;
    expect((pair("H8").adText.match(buzz) ?? []).length).toBeGreaterThanOrEqual(10);
    expect(pair("H8").key.filter((k) => k.expect === "cant_tell").length).toBeGreaterThanOrEqual(4);
  });
});
