import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEMO_ADS, DEMO_CV_LINES } from "@/lib/demo/data";
import { DEMO_V2_ADS } from "@/lib/v2/demo/data";
import { buildDemoChecks } from "@/lib/v2/demo/results";
import { LOGISTICS_REASONS } from "@/lib/v2/logisticsRule";
import { LANGUAGE_BELOW_REASON } from "@/lib/v2/languageRule";
import { VAGUE_REASON } from "@/lib/v2/concreteRule";
import { unprovenLive } from "./setup/proofRules";

// CR-73: the ten prepared results of the demo, written before the data. Every expected verdict, count and status below was worked out by hand from the invented CV (lib/demo/data.ts DEMO_CV_LINES) and
// the verdict's rules (lib/v2/verdict.ts); none is read from the code's output.
// The CV: L2 three years as a Reporting Analyst (2022-2025), L3 SQL, L4 monthly dashboards in Tableau, L5 a sales sheet in Excel, L7 customer questions and a stock list, L8 English (native), German (B2).
// It states no country, no hours and no permit, so a place or an hours requirement cannot be judged. It has no Python, no Power BI and no degree.

const M = "met";
const P = "partly";
const X = "missing";
const U = "cant_tell";

// in the order of the ten ads; "condition" and "quality" rows are listed apart on the page and never counted
const BY_HAND = [
  { level: "Strong", met: 3, partly: 1, musts: 4, statuses: [M, M, M, P, M, X, "condition", "quality"] }, // 7 of 8 half points
  { level: "Good", met: 3, partly: 0, musts: 4, statuses: [M, M, M, X, M] }, // 6 of 8
  { level: "Strong", met: 3, partly: 0, musts: 4, statuses: [M, M, M, U, X, "quality"] }, // 6 of 6 judged; the Berlin line is not judged
  { level: "Stretch", met: 2, partly: 0, musts: 4, statuses: [M, M, X, X, M] }, // 4 of 8
  { level: "Stretch", met: 1, partly: 1, musts: 3, statuses: [M, P, X, M, "quality"] }, // 3 of 6
  { level: "Long shot", met: 1, partly: 0, musts: 4, statuses: [M, X, X, X, M] }, // 2 of 8
  { level: "Good", met: 3, partly: 0, musts: 4, statuses: [M, M, M, X, M] }, // 6 of 8
  { level: "Long shot", met: 2, partly: 0, musts: 4, statuses: [X, M, M, X, X] }, // a must-have language is missing (German C1 asked, B2 given)
  { level: "Not enough to judge", met: 1, partly: 0, musts: 4, statuses: [U, U, U, M, "quality"] }, // one must-have judged of four
  { level: "Long shot", met: 0, partly: 0, musts: 3, statuses: [X, X, X, M, "condition", "quality"] }, // 0 of 6
];

const shownStatus = (r: { status: string; rule: string | null; type: string }) => (r.rule === "condition" ? "condition" : r.type === "quality" ? "quality" : r.status);

describe("CR-73: the demo's ten prepared results", () => {
  it("DV1: ten, for the demo's ten invented companies, in order", async () => {
    const checks = await buildDemoChecks();
    expect(checks.map((c) => [c.title, c.company])).toEqual(DEMO_ADS.map((a) => [a.title, a.company]));
  });
  it("DV2: the verdict and the must-have counts of each, as counted by hand", async () => {
    const checks = await buildDemoChecks();
    expect(checks.map((c) => [c.verdict.level, c.verdict.mustMet, c.verdict.mustPartly, c.verdict.mustTotal])).toEqual(BY_HAND.map((h) => [h.level, h.met, h.partly, h.musts]));
    expect(checks.map((c) => c.verdict.blocker)).toEqual(BY_HAND.map((_, i) => i === 7));
  });
  it("DV3: every requirement's status", async () => {
    const checks = await buildDemoChecks();
    expect(checks.map((c) => c.rows.map(shownStatus))).toEqual(BY_HAND.map((h) => h.statuses));
  });
  it("DV4: the zero-tolerance gate: every met or partly shows a line of the invented CV, word for word; nothing is unconfirmed or left out", async () => {
    for (const check of await buildDemoChecks()) {
      expect(unprovenLive(check)).toEqual([]);
      expect(check.dropped).toBe(0);
      for (const row of check.rows) {
        expect(row.status, row.quote).not.toBe("unconfirmed");
        for (const line of [...row.lines, ...row.hints]) expect(DEMO_CV_LINES[Number(line.id.slice(1)) - 1], line.id).toBe(line.text);
      }
    }
  });
  it("DV5: each requirement's words are in its ad", () => {
    for (const ad of DEMO_V2_ADS) for (const r of ad.requirements) expect(ad.text, r.quote).toContain(r.quote);
  });
  it("DV6: a prepared met with no CV line stops the build", async () => {
    const [first, ...rest] = DEMO_V2_ADS;
    const broken = { ...first, requirements: first.requirements.map((r, i) => (i === 0 ? { ...r, lines: [] } : r)) };
    await expect(buildDemoChecks([broken, ...rest])).rejects.toThrow(/Insight Analyst/);
  });
  it("DV7: so does one whose words are not in the CV line, and a requirement that is not in the ad", async () => {
    const [first, ...rest] = DEMO_V2_ADS;
    const misquoted = { ...first, requirements: first.requirements.map((r, i) => (i === 0 ? { ...r, cvQuote: "Wrote Python scripts" } : r)) };
    await expect(buildDemoChecks([misquoted, ...rest])).rejects.toThrow(/Insight Analyst/);
    const invented = { ...first, requirements: first.requirements.map((r, i) => (i === 0 ? { ...r, quote: "SAP is required" } : r)) };
    await expect(buildDemoChecks([invented, ...rest])).rejects.toThrow(/Insight Analyst/);
  });
  it("DV8: no reason is labelled as written by AI (no AI wrote them); a reason code wrote keeps its label", async () => {
    const checks = await buildDemoChecks();
    const rows = checks.flatMap((c) => c.rows);
    expect(rows.filter((r) => r.reasonBy === "ai")).toEqual([]);
    expect(checks[7].rows[0]).toMatchObject({ reason: LANGUAGE_BELOW_REASON, reasonBy: "code" });
    expect(checks[8].rows[0]).toMatchObject({ reason: LOGISTICS_REASONS.cant_tell, reasonBy: "code" });
    expect(checks[8].rows[2]).toMatchObject({ reason: VAGUE_REASON, reasonBy: "code" });
  });
  it("DV9: every invented word a visitor reads in a result is on the list for the owner (docs/v2/DEMO-WORDS.md)", async () => {
    const list = readFileSync("docs/v2/DEMO-WORDS.md", "utf8");
    for (const row of (await buildDemoChecks()).flatMap((c) => c.rows)) {
      expect(list, row.quote).toContain(row.quote);
      if (row.reasonBy !== "code" && row.reason && row.type !== "quality" && row.rule !== "condition") expect(list, row.reason).toContain(row.reason);
    }
  });
  // what tests/demoView.test.ts holds for the files of app/demo and lib/demo, held for the version 2 demo's files too
  it("DV10: the demo's files send nothing, keep nothing and know no key, consent or privacy page", () => {
    const FORBIDDEN = ["fetch(", "XMLHttpRequest", "sendBeacon", "indexedDB", "sessionStorage", "localStorage", "postJson", "accessFetch", "lib/ai/", "consent", "lib/privacy", "/privacy", "process.env"];
    for (const file of ["app/v2/DemoSplit.tsx", "app/demo/v2/page.tsx", "lib/v2/demo/data.ts", "lib/v2/demo/results.ts", "lib/v2/demo/wording.ts"]) {
      const src = readFileSync(file, "utf8");
      for (const word of FORBIDDEN) expect(src.includes(word), `${file}: ${word}`).toBe(false);
    }
  });
});
