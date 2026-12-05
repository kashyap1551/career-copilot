import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { demoBullets } from "@/app/demo/preparedBullets";
import { skills } from "@/fixtures/skills";
import { buildProfile } from "@/lib/cv/profile";
import { DEMO_CV_LINES } from "@/lib/demo/data";
import { parsePrepared, preparedFileSchema } from "@/lib/demo/prepared";
import { demoConfirm, startDemo } from "@/lib/demo/start";
import { checkBullet, type BulletReason } from "@/lib/engine/bulletCheck";
import { bulletsFrom } from "@/lib/engine/bulletsFrom";
import { BULLET_CUT_START_REASON } from "@/lib/saved/messages";
import { openJob } from "@/lib/saved/openJob";
import { demoBulletsMain } from "@/scripts/demoBulletsMain";
import { HAND } from "./demoBulletsHand";

// CR-23, tests first (decided by the owner on 2026-12-05): a bullet whose words are an unbroken run of its CV line's words that does not start at the
// line's first word is dropped, reason `cut-start`. Words are compared after the normalising the checks already do (case, accents, punctuation, numbers
// by value). A bullet that keeps the start, or that is not an unbroken run, is not touched by this rule. Every verdict was worked out by hand (R1 to R11
// in their order, then the new rule) before any code. Invented text only; no AI.

const OK = { ok: true } as const;
const NO = (reason: BulletReason) => ({ ok: false, reason }) as const;
const check = (bullet: string, lines: string[], cited: number[] = [1]) => checkBullet(bullet, cited, { lines, vocabulary: skills });
const demo = (bullet: string, line: number) => check(bullet, DEMO_CV_LINES, [line]);

const L3 = "Wrote SQL queries to reconcile order data";
const L4 = "Built monthly dashboards in Tableau";
const L5 = "Kept the weekly sales sheet in Excel";

describe("CR-23: the three fragments of the owner's run are dropped", () => {
  it("CU1: the three, each against its own line of the invented CV", () => {
    expect([DEMO_CV_LINES[2], DEMO_CV_LINES[3], DEMO_CV_LINES[4]]).toEqual([L3, L4, L5]);
    expect(demo("SQL queries to reconcile order data", 3)).toEqual(NO("cut-start"));
    expect(demo("sales sheet in Excel", 5)).toEqual(NO("cut-start"));
    expect(demo("dashboards in Tableau", 4)).toEqual(NO("cut-start"));
  });

  it("CU2: the comparison ignores case and punctuation, and a cut at both ends is dropped too", () => {
    expect(demo("sql Queries, to reconcile order data.", 3)).toEqual(NO("cut-start"));
    expect(demo("SQL queries to reconcile", 3)).toEqual(NO("cut-start"));
  });
});

describe("CR-23: what the rule does not touch", () => {
  it("CU3: a bullet that keeps the start, and the full line", () => {
    expect(demo("Wrote SQL queries", 3)).toEqual(OK);
    expect(demo("wrote SQL queries.", 3)).toEqual(OK);
    expect(demo(L3, 3)).toEqual(OK);
    expect(demo(L4, 4)).toEqual(OK);
    expect(demo(L5, 5)).toEqual(OK);
  });

  it("CU4: a reworded bullet is not an unbroken run, so this rule leaves it to the others (also one that drops the first word)", () => {
    expect(demo("Wrote SQL queries for order data", 3)).toEqual(OK);
    expect(demo("Wrote queries to reconcile order data", 3)).toEqual(OK);
    expect(demo("SQL queries for order data", 3)).toEqual(OK);
  });

  it("CU5: a line of one word: its word alone is too short as before, and nothing crashes", () => {
    expect(check("Bookkeeping", ["Bookkeeping"])).toEqual(NO("bad-length"));
    expect(check("Bookkeeping for sales", ["Bookkeeping"])).toEqual(NO("new-skill")); // "sales" is a skill of the list, so R5 speaks
  });

  it("CU6: a list mark before the first word is punctuation: the line starts at its first word", () => {
    expect(check("Wrote SQL queries", ["• " + L3])).toEqual(OK);
    expect(check("SQL queries to reconcile order data", ["- " + L3])).toEqual(NO("cut-start"));
  });

  it("CU7: a number is a word of the line: leaving out the number the line starts with leaves out its start", () => {
    const line = "3 years of Excel reporting for the sales team";
    expect(check("3 years of Excel reporting", [line])).toEqual(OK);
    expect(check("Three years of Excel reporting", [line])).toEqual(OK);
    expect(check("years of Excel reporting", [line])).toEqual(NO("cut-start"));
  });

  it("CU8: a run that also stands at the start of the line keeps the start", () => {
    const line = "Stock sheet checks and stock sheet checks for returns";
    expect(check("Stock sheet checks", [line])).toEqual(OK);
    expect(check("stock sheet checks for returns", [line])).toEqual(NO("cut-start"));
  });

  it("CU9: two cited lines: a run from the start of either line passes, a run from the middle of one does not", () => {
    const lines = [L4, L5];
    expect(check("Kept the weekly sales sheet", lines, [1, 2])).toEqual(OK);
    expect(check("weekly sales sheet in Excel", lines, [1, 2])).toEqual(NO("cut-start"));
  });

  it("CU10: the older rules still speak first", () => {
    expect(demo("to reconcile order data", 3)).toEqual(NO("fragment"));
    expect(demo("SQL queries to reconcile order", 5)).toEqual(NO("new-skill"));
  });

  it("CU11: the caller sees the reason", () => {
    const pairs = [{ id: 1, requirement: "SQL is required.", skillId: "sql", line: 1, text: L3 }];
    expect(bulletsFrom({ bullets: [{ pair: 1, text: "SQL queries to reconcile order data" }] }, pairs, skills).dropped).toEqual([{ pair: 1, reason: "cut-start" }]);
  });
});

describe("CR-23: the new reason in words (DRAFT for the owner)", () => {
  it("CU14: the exact sentence", () => {
    expect(BULLET_CUT_START_REASON).toBe("It leaves out the start of your CV line.");
  });

  it("CU15: the demo run's output names it beside the code, and the fragment is not kept (fake writer, no AI)", async () => {
    let out = "";
    let saved = "";
    const code = await demoBulletsMain({
      env: { AI_ENABLED: "true", DEMO_BULLETS_GO: "yes", GROQ_API_KEY: "fingerprint-probe-not-a-key", GROQ_MODEL: "openai/gpt-oss-120b" },
      loadEnv: () => {},
      requestHash: async () => "5e3da9fa30",
      write: async (pairs) => ({ bullets: pairs.map((p) => ({ pair: p.id, text: p.line === L3 ? "SQL queries to reconcile order data" : p.line })), asked: pairs.length, dropped: [] }),
      sleep: async () => {},
      now: () => Date.UTC(2026, 11, 5),
      readFile: () => '{ "ads": [] }',
      writeFile: (text) => void (saved = text),
      save: (name) => `eval-runs/${name}`,
      out: (text) => void (out += text),
      err: () => {},
    });
    expect(code).toBe(0);
    expect(out).toContain(`cut-start (${BULLET_CUT_START_REASON}): "SQL queries to reconcile order data"`);
    expect(saved).not.toContain('"SQL queries to reconcile order data"');
  });
});

describe("CR-23: the real prepared file", () => {
  const raw: unknown = JSON.parse(readFileSync(join(process.cwd(), "lib/demo/preparedBullets.json"), "utf8"));
  const file = preparedFileSchema.parse(raw);
  // by hand from the owner's run of 2026-12-05: 15 bullets, less the 3 fragments
  const EXPECTED: [title: string, lines: number[]][] = [
    ["Insight Analyst", [3, 4, 5]],
    ["Records Clerk", [5]],
    ["Revenue Analyst", []],
    ["BI Engineer", [3]],
    ["Budget Analyst", [5]],
    ["Data Platform Engineer", [3]],
    ["Dashboard Specialist", [4, 3]],
    ["Management Reporting Lead", [5]],
    ["Site Coordinator", [3, 4]],
  ];

  it("CU12: nine ads, twelve bullets; the Revenue Analyst ad keeps its entry with no bullet", () => {
    expect(file.ads.map((a) => [a.title, a.bullets.map((b) => b.line)])).toEqual(EXPECTED);
    expect(file.ads.flatMap((a) => a.bullets)).toHaveLength(12);
  });

  it("CU13: on the demo as a visitor first sees it, all twelve are shown, and the Revenue Analyst ad has pairs and no prepared bullet", async () => {
    const start = await startDemo();
    const built = buildProfile(start.cv.lines, start.cv.result.skills, demoConfirm(start), skills);
    let shown = 0;
    for (const ad of HAND) {
      const record = start.ads.find((a) => a.reading.job.title === ad.title)!;
      const opened = openJob(record, { stamps: start.ctx.stamps, skills });
      if (opened.kind === "newer-version") throw new Error("not opened");
      const state = demoBullets(parsePrepared(raw), opened.reading.job, built);
      if (ad.title === "Revenue Analyst") expect(state).toEqual({ kind: "none" });
      else if (ad.pairs.length === 0) expect(state).toEqual({ kind: "nothing" });
      else {
        expect(state.kind, ad.title).toBe("shown");
        if (state.kind === "shown") shown += state.bullets.length;
      }
    }
    expect(shown).toBe(12);
  });
});
