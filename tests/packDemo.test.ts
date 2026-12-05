import { describe, expect, it } from "vitest";
import { demoPack } from "@/app/demo/preparedPack";
import { reportFor } from "@/app/savedAdRows";
import { skills } from "@/fixtures/skills";
import { packInputFor } from "@/lib/cv/packFor";
import { buildProfile } from "@/lib/cv/profile";
import { parsePreparedPacks, type PreparedPackFile } from "@/lib/demo/preparedPack";
import file from "@/lib/demo/preparedPacks.json";
import { demoConfirm, startDemo } from "@/lib/demo/start";
import { openJob } from "@/lib/saved/openJob";
import { loadJob } from "@/lib/saved/saved";

// CR-32 (docs/PLAN-INTERVIEW-PACK.md section 8): the demo's prepared pack. Worked out by hand from the demo's data: the person has SQL (CV line 3),
// Tableau (4) and Excel (5); "Dashboard Specialist" asks Power BI and Tableau (musts) and SQL (nice). So: cited lines 4 then 3, the kept skills' line 5,
// then 1, 2, 6, 7, 8; Power BI is the one missing must-have.

async function demoAd(title: string, untick: string[] = []) {
  const demo = await startDemo();
  const confirm = demoConfirm(demo);
  const built = buildProfile(demo.cv.lines, demo.cv.result.skills, { ...confirm, keptIds: confirm.keptIds.filter((k) => !untick.includes(k)) }, skills);
  for (const ad of demo.ads) {
    const loaded = await loadJob(demo.ctx, ad.id);
    if (!loaded.ok || !loaded.job) continue;
    const opened = openJob(loaded.job, { stamps: demo.ctx.stamps, skills });
    if (opened.kind === "newer-version" || opened.reading.job.title !== title) continue;
    const report = reportFor(opened.reading, built, skills, demo.cv.result.unlisted);
    return { job: opened.reading.job, input: packInputFor(opened.reading.job.title, opened.reading.job.company, report.picks, built) };
  }
  throw new Error("no such ad");
}

const PREPARED: PreparedPackFile = {
  ads: [
    {
      title: "Dashboard Specialist",
      company: "Corvane Tools Ltd",
      requestHash: "0123456789",
      model: "invented",
      date: "2026-12-05",
      pack: {
        questions: [
          { question: "How did you build your dashboards?", requirement: "Tableau is required.", points: [{ text: "Speak about the monthly dashboards.", line: 4, quote: "Built monthly dashboards" }] },
          { question: "Which ETL steps did you run?", requirement: null, points: [{ text: "Speak about the monthly dashboards.", line: 4, quote: "Built monthly dashboards" }] },
          { question: "How would you start with Power BI?", requirement: "Power BI is required.", points: [] },
        ],
        gaps: [{ requirement: "Power BI is required.", advice: "Say that your CV does not show Power BI yet.", line: null, quote: null }],
        ask: ["Who reads the dashboards each morning?"],
        whyMe: [{ text: "You built monthly dashboards.", line: 4, quote: "dashboards in Tableau" }],
      },
    },
  ],
};

describe("CR-32 the demo's pack", () => {
  it("PD1: the request of the demo's ad is the page's own", async () => {
    const { input } = await demoAd("Dashboard Specialist");
    expect(input.kind === "ready" && input.request.lines.map((l) => l.n)).toEqual([4, 3, 5, 1, 2, 6, 7, 8]);
    expect(input.kind === "ready" && input.request.requirements.map((r) => [r.text, r.importance, r.result])).toEqual([
      ["Power BI is required.", "must", "missing"],
      ["Tableau is required.", "must", "met"],
      ["SQL is a plus.", "nice", "met"],
    ]);
  });

  // CR-35: the file holds the owner's run of 2026-12-05 (3 calls, read and accepted by the reviewer). The counts are those the run itself printed.
  // CR-38: P12 takes two of the first ad's three "why me" items: one says "strong", one "attention to detail", and neither CV line nor ad holds those
  // words (read by hand in the file). Nothing else of the three packs holds a listed word.
  it("PD2: the owner's run is in the file, in the shape; its three ads show every item of it but the two praise drops; another ad has none", async () => {
    const prepared = parsePreparedPacks(file);
    expect(prepared?.ads.map((a) => [a.title, a.company, a.requestHash, a.model, a.date])).toEqual(
      [["Insight Analyst", "Quillon Foods Ltd"], ["Dashboard Specialist", "Corvane Tools Ltd"], ["Data Platform Engineer", "Fenwick Quarry Ltd"]].map((ad) => [...ad, "18d01ea51c", "openai/gpt-oss-120b", "2026-12-05"]),
    );
    const shown: [string, number[], number][] = [];
    for (const title of ["Insight Analyst", "Dashboard Specialist", "Data Platform Engineer"]) {
      const { job, input } = await demoAd(title);
      const out = demoPack(prepared, job, input);
      if (out.kind !== "shown") throw new Error(`no pack for ${title}`);
      const { questions, gaps, ask, whyMe } = out.data.pack;
      shown.push([title, [questions.length, gaps.length, ask.length, whyMe.length], out.data.dropped.length]);
    }
    expect(shown).toEqual([
      ["Insight Analyst", [8, 0, 3, 1], 2],
      ["Dashboard Specialist", [8, 1, 3, 3], 0],
      ["Data Platform Engineer", [8, 2, 3, 5], 0],
    ]);
    const other = await demoAd("Records Clerk");
    expect(demoPack(prepared, other.job, other.input)).toEqual({ kind: "none" });
    expect(demoPack(null, other.job, other.input)).toEqual({ kind: "none" });
  });

  it("PD3: a prepared pack is checked again when shown; the planted bad question drops; the advice finds its requirement by its words", async () => {
    const { job, input } = await demoAd("Dashboard Specialist");
    const out = demoPack(PREPARED, job, input);
    expect(out.kind).toBe("shown");
    if (out.kind !== "shown") return;
    expect(out.data.pack.questions.map((q) => [q.question, q.requirement])).toEqual([["How did you build your dashboards?", 2], ["How would you start with Power BI?", 1]]); // CR-33: each question finds its requirement by its words
    expect(out.data.pack.gaps).toEqual([{ requirement: 1, advice: "Say that your CV does not show Power BI yet.", line: null, quote: null }]);
    expect(out.data.dropped).toEqual([{ part: "question", reason: "new-name" }]);
  });

  it("PD4: another ad has no pack; advice for a requirement that is not missing is left out, not counted as dropped", async () => {
    const other = await demoAd("Records Clerk");
    expect(demoPack(PREPARED, other.job, other.input)).toEqual({ kind: "none" });
    const { job, input } = await demoAd("Dashboard Specialist");
    const extra: PreparedPackFile = { ads: [{ ...PREPARED.ads[0], pack: { ...PREPARED.ads[0].pack, gaps: [{ requirement: "Tableau is required.", advice: "x", line: null, quote: null }] } }] };
    const out = demoPack(extra, job, input);
    expect(out.kind === "shown" && [out.data.pack.gaps, out.data.dropped.map((d) => d.part)]).toEqual([[], ["question"]]);
  });

  it("PD5: when nothing passes any more there is no pack", async () => {
    const { job, input } = await demoAd("Dashboard Specialist");
    const bad: PreparedPackFile = { ads: [{ ...PREPARED.ads[0], pack: { questions: [], gaps: [], ask: ["Do you use Python?"], whyMe: [] } }] };
    expect(demoPack(bad, job, input)).toEqual({ kind: "none" });
  });

  it("PD6: a file that is not the shape gives null", () => {
    expect(parsePreparedPacks({ ads: [{ title: "x" }] })).toBeNull();
    expect(parsePreparedPacks("no")).toBeNull();
  });
});
