import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { askBullets, bulletCandidates, requestBodyFor } from "@/app/bullets";
import { POST } from "@/app/api/bullets/route";
import { skills } from "@/fixtures/skills";
import { INSTRUCTIONS_BULLETS } from "@/lib/ai/writeBullets";
import { toViewAnswers } from "@/lib/cv/checkBridge";
import { buildCheckPlan, extrasFor } from "@/lib/cv/checkPlan";
import { buildProfile, type BuiltProfile, type ConfirmState } from "@/lib/cv/profile";
import type { BulletPair } from "@/lib/engine/bulletPairs";
import type { CvSkill } from "@/lib/engine/fromCv";
import type { Job, Requirement } from "@/lib/engine/types";
import { sourceLine, sourceLineOnly } from "@/lib/saved/messages";
import { ad } from "./support/roadmapFixtures";

// CR-24, stand-in tests (CR-12 open product point 3): a skill that is NOT on our skill list can give a CV bullet, a path the counted bullets run of 2026-11-24 never
// saw. Here the whole path runs with stand-ins: the check's reply -> the page's proof -> the pair -> the body the page sends -> the real route and the real writer on a
// FAKE network (no AI, no network, a dummy key) -> the checks of the route -> the page's own second check. The behaviour is kept as it is; these tests only hold it.
// A stand-in says nothing about what the real AI writes for such a pair. Every expected pair, body and verdict below was worked out by hand from the rules
// (docs/PLAN-8.3.md section 3 and its amendments) before the tests ran. Invented text only.

const CV = [
  "Alex Example", // 1
  "Wrote SQL queries for the weekly report", // 2
  "Helped nurses dress wounds on a surgical ward", // 3 ("helped" is a limiting word)
  "Booked new patients in at the front desk", // 4
];

const prop = (name: string, skillId: string, listed: boolean, line: number, quote: string): CvSkill => ({ name, skillId, listed, line, quote, label: "named" });
const SQL = prop("SQL", "sql", true, 2, "SQL");
const WOUND_SKILL = prop("Wound care", "new:wound-care", false, 3, "dress wounds"); // not on our list; kept with its line
const confirm = (keptIds: string[]): ConfirmState => ({ keptIds, added: [], inProgress: [], languages: [], cities: "Berlin", workModes: [], years: "", availableFrom: "" });
const person = (proposals: CvSkill[] = [SQL]): BuiltProfile => buildProfile(CV, proposals, confirm(proposals.map((p) => p.skillId)), skills);

const req = (id: string, quote: string): Requirement => ({ skillIds: [id], importance: "must", quote });
const R_SQL = req("sql", "You write SQL queries.");
const R_WOUND = req("new:wound-care", "You can care for wounds.");
const R_INTAKE = req("new:patient-intake", "You can run patient intake.");
const jobOf = (reqs: Requirement[]): Job => ad("pasted-ad", "Invented Ad", "Invented Co", reqs);

type Reply = { requirement: number; verdict: "met" | "partly" | "none"; entry: number | null; quote: string | null };
// The click's own way: the plan of the check, a stand-in reply of /api/check (requirement n and entry n as sent; entry n is CV line n here), the page's proof,
// and the answers the page may use.
function answersOf(job: Job, built: BuiltProfile, replies: Reply[]) {
  const plan = buildCheckPlan(job, built, skills, null);
  const bridged = toViewAnswers({ requirements: plan.requirements, entries: plan.entries }, { answers: replies, thrownAway: 0 });
  if (!bridged.ok) throw new Error("the invented reply has a bad shape");
  return extrasFor({ key: plan.key, answers: bridged.answers, thrownAway: bridged.thrownAway, sent: plan.requirements.length }, plan)?.answers;
}

// ---- the stand-ins for the network ------------------------------------------------------------------------------------------------------------
const realFetch = globalThis.fetch;
beforeEach(() => {
  vi.stubEnv("GROQ_API_KEY", "fingerprint-probe-not-a-key");
  vi.stubEnv("GROQ_MODEL", "probe-model");
});
afterEach(() => {
  vi.unstubAllEnvs();
  globalThis.fetch = realFetch;
});

// A fake Groq: records what is sent and answers with the bullets given. No network.
function fakeGroq(bullets: { pair: number; text: string }[]) {
  const sent: { messages: { role: string; content: unknown }[] }[] = [];
  globalThis.fetch = (async (_url: unknown, init?: { body?: unknown }) => {
    sent.push(JSON.parse(String(init?.body)));
    return new Response(
      JSON.stringify({
        id: "probe", object: "chat.completion", created: 1, model: "probe",
        choices: [{ index: 0, message: { role: "assistant", content: JSON.stringify({ bullets }) }, finish_reason: "stop" }],
        usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  }) as typeof fetch;
  return sent;
}

// One press: the page's logic posts to the real route handler; the route's reply is kept for the test.
async function press(pairs: BulletPair[]) {
  const seen: { body?: unknown; reply?: unknown } = {};
  const outcome = await askBullets(pairs, {
    post: async (body) => {
      seen.body = body;
      const res = await POST(new Request("http://localhost/api/bullets", { method: "POST", body: JSON.stringify(body) }));
      seen.reply = await res.clone().json();
      return { kind: "answer", res };
    },
  });
  return { outcome, ...seen };
}

const textOf = (content: unknown): string => (typeof content === "string" ? content : (content as { text?: string }[]).map((part) => part.text ?? "").join(""));

describe("CR-24: a requirement outside our skill list, judged met by the check", () => {
  const job = jobOf([R_SQL, R_WOUND, R_INTAKE]);
  const MET: Reply[] = [
    { requirement: 1, verdict: "met", entry: 3, quote: "dress wounds on a surgical ward" }, // sent: 1 = wound care, 2 = patient intake
    { requirement: 2, verdict: "met", entry: 4, quote: "Booked new patients" },
  ];
  const pairsNow = () => {
    const built = person();
    return bulletCandidates(job, built, answersOf(job, built, MET));
  };

  it("OL1: the met rows become pairs after the skill list's own, each with the line the check cited and no skill of our list", () => {
    expect(bulletCandidates(job, person())).toEqual([{ id: 1, requirement: "You write SQL queries.", skillId: "sql", line: 2, text: CV[1] }]); // before the check
    expect(pairsNow()).toEqual([
      { id: 1, requirement: "You write SQL queries.", skillId: "sql", line: 2, text: CV[1] },
      { id: 2, requirement: "You can care for wounds.", skillId: "", line: 3, text: CV[2] },
      { id: 3, requirement: "You can run patient intake.", skillId: "", line: 4, text: CV[3] },
    ]);
  });

  it("OL2: the page sends the number, the ad's words and the CV line, nothing else; the writer sends the same to the AI with the approved instructions", async () => {
    const body = {
      pairs: [
        { id: 1, requirement: "You write SQL queries.", line: CV[1] },
        { id: 2, requirement: "You can care for wounds.", line: CV[2] },
        { id: 3, requirement: "You can run patient intake.", line: CV[3] },
      ],
    };
    expect(requestBodyFor(pairsNow())).toEqual(body);
    const sent = fakeGroq([]);
    const out = await press(pairsNow());
    expect(out.body).toEqual(body);
    expect(sent).toHaveLength(1);
    const [system, user] = sent[0].messages;
    expect(textOf(system.content)).toBe(INSTRUCTIONS_BULLETS);
    expect(textOf(user.content)).toBe(
      "Write one bullet for each pair.\n\n<pairs>\n" +
        "Pair 1\nRequirement: You write SQL queries.\nCV line: Wrote SQL queries for the weekly report\n\n" +
        "Pair 2\nRequirement: You can care for wounds.\nCV line: Helped nurses dress wounds on a surgical ward\n\n" +
        "Pair 3\nRequirement: You can run patient intake.\nCV line: Booked new patients in at the front desk\n</pairs>",
    );
    expect(JSON.stringify(sent[0])).not.toMatch(/new:|ev:\d|wound-care|patient-intake/); // no id of any kind
  });

  it("OL3: the checks judge such a bullet like any other: a word taken from the requirement and a lost start of the line are dropped; the kept one is shown", async () => {
    // pair 1: the line itself: accepted. pair 2: "care" is the requirement's word, not the line's: new-word. pair 3: the line from its second word on: cut-start.
    fakeGroq([
      { pair: 1, text: "Wrote SQL queries for the weekly report" },
      { pair: 2, text: "Helped nurses care for wounds on a surgical ward" },
      { pair: 3, text: "new patients in at the front desk" },
    ]);
    const out = await press(pairsNow());
    expect(out.reply).toEqual({
      bullets: [{ pair: 1, text: "Wrote SQL queries for the weekly report" }],
      asked: 3,
      dropped: [{ pair: 2, reason: "new-word" }, { pair: 3, reason: "cut-start" }],
    });
    expect(out.outcome).toEqual({ kind: "shown", bullets: [{ pair: 1, line: 2, text: CV[1], source: sourceLineOnly(2) }], dropped: 2 });
  });

  it("OL4: the check drops the only bullet of a met row: the limiting word of the line is lost, so nothing is shown", async () => {
    const only = jobOf([R_WOUND]);
    const built = person();
    const pairs = bulletCandidates(only, built, answersOf(only, built, [MET[0]]));
    expect(pairs).toEqual([{ id: 1, requirement: "You can care for wounds.", skillId: "", line: 3, text: CV[2] }]);
    fakeGroq([{ pair: 1, text: "Dress wounds on a surgical ward" }]); // "Helped" is gone
    const out = await press(pairs);
    expect(out.reply).toEqual({ bullets: [], asked: 1, dropped: [{ pair: 1, reason: "lost-qualifier" }] });
    expect(out.outcome).toEqual({ kind: "none-passed" });
  });

  it("OL5: the page checks again against the cited line: a route reply that wrongly carries such a bullet shows nothing", async () => {
    const reply = { bullets: [{ pair: 2, text: "Helped nurses care for wounds on a surgical ward" }], asked: 3, dropped: [] };
    const outcome = await askBullets(pairsNow(), { post: async () => ({ kind: "answer", res: new Response(JSON.stringify(reply), { status: 200 }) }) });
    expect(outcome).toEqual({ kind: "none-passed" });
  });
});

describe("CR-24: a kept skill outside our skill list that the ad names the same way (no check)", () => {
  const job = jobOf([R_INTAKE, R_WOUND]);

  it("OL6: it gives a pair without a click, on the CV line the skill was read from; the check's row comes after it", () => {
    const built = person([SQL, WOUND_SKILL]);
    const own = { id: 1, requirement: "You can care for wounds.", skillId: "kept:wound-care", line: 3, text: CV[2] };
    expect(bulletCandidates(job, built)).toEqual([own]);
    // only patient intake is left for the check: sent as requirement 1
    const answers = answersOf(job, built, [{ requirement: 1, verdict: "met", entry: 4, quote: "Booked new patients" }]);
    expect(bulletCandidates(job, built, answers)).toEqual([own, { id: 2, requirement: "You can run patient intake.", skillId: "", line: 4, text: CV[3] }]);
    expect(requestBodyFor(bulletCandidates(job, built))).toEqual({ pairs: [{ id: 1, requirement: "You can care for wounds.", line: CV[2] }] });
  });

  it("OL7: its bullet passes or is dropped by the same checks", async () => {
    const pairs = bulletCandidates(jobOf([R_WOUND]), person([SQL, WOUND_SKILL]));
    fakeGroq([{ pair: 1, text: "Helped nurses dress wounds" }]); // the start of the line, with its limiting word: accepted
    expect((await press(pairs)).outcome).toEqual({ kind: "shown", bullets: [{ pair: 1, line: 3, text: "Helped nurses dress wounds", source: sourceLine(3, CV[2]) }], dropped: 0 });
    fakeGroq([{ pair: 1, text: "Helped nurses with wound care on a surgical ward" }]); // "care" is not on the line: new-word
    const dropped = await press(pairs);
    expect(dropped.reply).toEqual({ bullets: [], asked: 1, dropped: [{ pair: 1, reason: "new-word" }] });
    expect(dropped.outcome).toEqual({ kind: "none-passed" });
  });
});
