import { describe, expect, it } from "vitest";
import { bulletEvalCvFixtures, bulletEvalJobs } from "@/fixtures/bullet-eval";
import { skills } from "@/fixtures/skills";
import { bulletCandidates } from "@/app/bullets";
import { profileReport } from "@/app/fitReport";
import type { ViewAnswer } from "@/lib/cv/engineView";
import { buildProfile, type BuiltProfile, type ConfirmState } from "@/lib/cv/profile";
import { hasLearningMarker, MAX_PAIRS, type BulletPair } from "@/lib/engine/bulletPairs";
import { evalCvs, profileFromKey } from "@/lib/engine/evalBulletsProfile";
import type { CvSkill } from "@/lib/engine/fromCv";
import { squeezeWords } from "@/lib/engine/sentences";
import type { Job, Requirement } from "@/lib/engine/types";
import { bulletRequestPairSchema } from "@/lib/schemas/bullets";
import { ad } from "./support/roadmapFixtures";

// CR-19, tests first (owner's decision of 2026-12-05): the bullet candidates follow the fit report's rows. A row the report shows as met sends the requirement's
// words with the CV line that row cites; a CV line the report does not cite for a met row is never sent. An "or" sentence cites the line of its first met part
// only. A sentence of "and" cites the line of each part (the parts the check answered share one line). Every expected pair below was worked out by hand before
// the code. Invented text only.

const CV = [
  "Alex Example", // 1
  "Wrote SQL queries for the weekly report", // 2
  "Dressed and monitored wounds on a surgical ward", // 3
  "Kept the books in Excel", // 4
  "Answered visitors at the reception counter", // 5
  "Currently learning Python in an evening course", // 6
];

const prop = (name: string, skillId: string, line: number, quote: string): CvSkill => ({ name, skillId, listed: true, line, quote, label: "named" });
const SQL = prop("SQL", "sql", 2, "SQL");
const EXCEL = prop("Excel", "excel", 4, "Excel");
const DESK = prop("Customer service", "customer-service", 5, "Answered visitors");
const PYTHON = prop("Python", "python", 6, "Python");
const confirm = (keptIds: string[]): ConfirmState => ({ keptIds, added: [], inProgress: [], languages: [], cities: "Berlin", workModes: [], years: "", availableFrom: "" });
const person = (proposals: CvSkill[] = [SQL, EXCEL]): BuiltProfile => buildProfile(CV, proposals, confirm(proposals.map((p) => p.skillId)), skills);

const req = (importance: "must" | "nice", id: string, quote: string): Requirement => ({ skillIds: [id], importance, quote });
const jobOf = (reqs: Requirement[]): Job => ad("pasted-ad", "Invented Ad", "Invented Co", reqs);
// The parts the reading makes of one ad sentence: the same quote on each.
const parts = (words: string, ...ids: string[]) => ids.map((id) => req("must", id, words));

const answer = (index: number, line: number, verdict: ViewAnswer["verdict"] = "met"): ViewAnswer => ({
  index,
  verdict,
  entry: { name: `CV line ${line}`, skillId: `line:${line}`, evidence: { line, text: CV[line - 1] }, inferred: false },
  quote: CV[line - 1],
});
const brief = (pairs: BulletPair[]) => pairs.map((p) => [p.id, p.requirement, p.line, p.text]);

describe("CR-19: an 'or' sentence sends only the line the report cites", () => {
  const words = "SQL or Excel is needed.";

  it("B1: both on the CV: one pair for the sentence, with the line of the first met part", () => {
    expect(bulletCandidates(jobOf(parts(words, "sql", "excel")), person())).toEqual([{ id: 1, requirement: words, skillId: "sql", line: 2, text: CV[1] }]);
    // the parts read in the other order: the report cites the Excel line, so that one is sent
    expect(bulletCandidates(jobOf(parts(words, "excel", "sql")), person())).toEqual([{ id: 1, requirement: words, skillId: "excel", line: 4, text: CV[3] }]);
  });

  it("B2: one part met by the skill list, another by the check on a different line: only the cited line, whichever it is", () => {
    const mixed = "SQL or wound care is needed.";
    // the listed part is read first: the report cites line 2
    expect(brief(bulletCandidates(jobOf(parts(mixed, "sql", "new:wound-care")), person(), [answer(1, 3)]))).toEqual([[1, mixed, 2, CV[1]]]);
    // the checked part is read first: the report cites line 3, and the SQL line is not sent
    expect(bulletCandidates(jobOf(parts(mixed, "new:wound-care", "sql")), person(), [answer(0, 3)])).toEqual([{ id: 1, requirement: mixed, skillId: "", line: 3, text: CV[2] }]);
    // the check says partly: the listed part is the met one, so its line is cited
    expect(brief(bulletCandidates(jobOf(parts(mixed, "new:wound-care", "sql")), person(), [answer(0, 3, "partly")]))).toEqual([[1, mixed, 2, CV[1]]]);
  });

  it("B3: when the cited line cannot be used (a learning marker), the row gives no pair; the uncited line does not take its place", () => {
    const either = "Python or SQL is needed.";
    expect(bulletCandidates(jobOf(parts(either, "python", "sql")), person([SQL, PYTHON]))).toEqual([]);
  });

  it("B4: a line the sentence does not cite is still sent when another met row cites it", () => {
    const job = jobOf([...parts(words, "sql", "excel"), req("must", "excel", "Excel is required.")]);
    expect(brief(bulletCandidates(job, person()))).toEqual([
      [1, words, 2, CV[1]],
      [2, "Excel is required.", 4, CV[3]],
    ]);
  });

  it("B5: the sentence is a must when any part is a must: its pair comes before the nice-to-haves", () => {
    const job = jobOf([req("nice", "customer-service", "Reception work is a plus."), req("nice", "sql", words), req("must", "excel", words)]);
    expect(brief(bulletCandidates(job, person([SQL, EXCEL, DESK])))).toEqual([
      [1, words, 2, CV[1]],
      [2, "Reception work is a plus.", 5, CV[4]],
    ]);
  });
});

describe("CR-19: 'and' sentences and separate sentences keep their pairs; a row that is not met gives none", () => {
  it("B6: an 'and' sentence, both parts on the CV: the report cites both lines, so each gives its pair", () => {
    const words = "SQL and Excel are needed.";
    expect(brief(bulletCandidates(jobOf(parts(words, "sql", "excel")), person()))).toEqual([
      [1, words, 2, CV[1]],
      [2, words, 4, CV[3]],
    ]);
  });

  it("B7: two separate sentences: two pairs", () => {
    const job = jobOf([req("must", "sql", "SQL is required."), req("must", "excel", "Excel is required.")]);
    expect(brief(bulletCandidates(job, person()))).toEqual([
      [1, "SQL is required.", 2, CV[1]],
      [2, "Excel is required.", 4, CV[3]],
    ]);
  });

  it("B8: an 'and' sentence met by the list and by the check: both lines are cited; the engine's pair comes before the check's", () => {
    const words = "You need wound care and SQL.";
    const job = jobOf(parts(words, "new:wound-care", "sql"));
    expect(brief(bulletCandidates(job, person(), [answer(0, 3)]))).toEqual([
      [1, words, 2, CV[1]],
      [2, words, 3, CV[2]],
    ]);
  });

  it("B10: the parts the check answered share one line in the row, so only that line is sent, even if a second answer for the sentence were handed in", () => {
    const words = "You can care for wounds and work at reception.";
    const job = jobOf(parts(words, "new:wound-care", "new:reception"));
    expect(brief(bulletCandidates(job, person(), [answer(0, 3), answer(1, 5)]))).toEqual([[1, words, 3, CV[2]]]);
  });

  it("B11: a second cited line of an 'and' sentence that is not the profile's line is not sent", () => {
    const words = "You need SQL and wound care.";
    const job = jobOf(parts(words, "sql", "new:wound-care"));
    const wrong = answer(1, 3);
    const damaged: ViewAnswer = { ...wrong, entry: { ...wrong.entry!, evidence: { line: 3, text: "Led the surgical ward" } } };
    expect(brief(bulletCandidates(job, person(), [damaged]))).toEqual([[1, words, 2, CV[1]]]);
  });

  it("B9: an 'and' sentence that is not met (missing, not judged, or partly) gives no pair, also for its met part", () => {
    expect(bulletCandidates(jobOf(parts("SQL and Tableau are needed.", "sql", "tableau")), person())).toEqual([]);
    const open = jobOf(parts("You need SQL and wound care.", "sql", "new:wound-care"));
    expect(bulletCandidates(open, person())).toEqual([]); // not judged before a check
    expect(bulletCandidates(open, person(), [answer(1, 3, "partly")])).toEqual([]);
    expect(bulletCandidates(open, person(), [answer(1, 3, "none")])).toEqual([]);
  });
});

// ---- the property: every line sent is a line the report cites for a met row ---------------------------------------------------------------------
// The made-up CVs and jobs of the bullets eval (fixtures/bullet-eval, which holds the older ones too). Each job as it is, and with its requirements joined
// two by two into one invented sentence ("or" / "and"), without and with an unlisted third part that a faked check answers. What the report cites is read
// from the report's own row texts, not from the code under test.

// A cited line in a row's text: `CV line n: "`. After a ";" it is an extra line of the check, which is cited but never sent (CR-17).
const ANY_CITED = /CV line (\d+): "/g;
const MAIN_CITED = /(?<!;) CV line (\d+): "/g;

function citedByMetRows(job: Job, built: BuiltProfile, answers: ViewAnswer[]) {
  const report = profileReport(job, built, skills, [], answers.length > 0 ? { answers } : undefined);
  const met = [
    ...report.rows.filter((r) => r.status === "met").map((r) => ({ words: r.quote, text: r.detail })),
    ...(report.aiRows ?? []).filter((r) => r.verdict === "met").map((r) => ({ words: r.quote, text: r.text })),
  ];
  return met.map((row) => ({
    words: squeezeWords(row.words),
    all: [...row.text.matchAll(ANY_CITED)].map((m) => Number(m[1])),
    main: [...row.text.matchAll(MAIN_CITED)].map((m) => Number(m[1])),
  }));
}

function joined(job: Job, word: "or" | "and", open: boolean): Job {
  const out: Requirement[] = [];
  for (let i = 0; i < job.requirements.length; i += 2) {
    const two = job.requirements.slice(i, i + 2);
    const words = `Invented sentence ${i / 2 + 1}: this ${word} that.`;
    const third: Requirement[] = open ? [{ skillIds: [`new:invented-${i / 2 + 1}`], importance: "must", quote: words }] : [];
    const group = [...two.map((r) => ({ ...r, quote: words })), ...third];
    out.push(...(i % 4 === 0 ? group : group.reverse())); // both orders of reading
  }
  return { ...job, requirements: out };
}

// The faked check: one answer for each unlisted part, on a CV line chosen by position; every third answer is partly, the rest met.
function fakedAnswers(job: Job, lines: string[]): ViewAnswer[] {
  return job.requirements.flatMap((r, i): ViewAnswer[] => {
    if (!r.skillIds[0].startsWith("new:")) return [];
    const line = (i % lines.length) + 1;
    const verdict = i % 3 === 0 ? "partly" : "met";
    return [{ index: i, verdict, entry: { name: `CV line ${line}`, skillId: `line:${line}`, evidence: { line, text: lines[line - 1] }, inferred: false }, quote: lines[line - 1] }];
  });
}

describe("CR-19: every line sent is a line the report cites for a met row (the made-up CVs and jobs)", () => {
  it("P1: nothing else is sent, and under the cap no usable cited line is left out", () => {
    let sent = 0;
    let fromCheck = 0;
    const wrong: string[] = [];
    for (const cv of evalCvs(bulletEvalCvFixtures)) {
      const profile = profileFromKey(cv.key, cv.lines, skills);
      const proposals = profile.skills.flatMap((s) => (s.kind === "have" && s.evidence ? [prop(s.skillId, s.skillId, s.evidence.line, s.evidence.text)] : []));
      const built = buildProfile(cv.lines, proposals, confirm(proposals.map((p) => p.skillId)), skills);
      for (const base of bulletEvalJobs) {
        const variants = { plain: base, or: joined(base, "or", false), and: joined(base, "and", false), orCheck: joined(base, "or", true), andCheck: joined(base, "and", true) };
        for (const [name, job] of Object.entries(variants)) {
          const answers = fakedAnswers(job, built.profile.cvLines);
          const rows = citedByMetRows(job, built, answers);
          const pairs = bulletCandidates(job, built, answers);
          const where = `${cv.id} x ${base.id} (${name})`;
          sent += pairs.length;
          fromCheck += pairs.filter((p) => p.skillId === "").length;
          for (const p of pairs) {
            if (!rows.some((r) => r.words === squeezeWords(p.requirement) && r.all.includes(p.line))) wrong.push(`${where}: line ${p.line} sent, not cited`);
          }
          if (new Set(pairs.map((p) => p.line)).size !== pairs.length) wrong.push(`${where}: a line sent twice`);
          if (pairs.length >= MAX_PAIRS) continue;
          for (const r of rows) {
            for (const line of r.main) {
              const text = built.profile.cvLines[line - 1];
              const usable = !hasLearningMarker(text) && bulletRequestPairSchema.safeParse({ id: 1, requirement: r.words, line: text }).success;
              if (usable && !pairs.some((p) => p.line === line)) wrong.push(`${where}: line ${line} cited, not sent`);
            }
          }
        }
      }
    }
    expect(wrong).toEqual([]);
    expect(sent).toBeGreaterThan(100); // the property is not empty
    expect(fromCheck).toBeGreaterThan(20);
  });
});
