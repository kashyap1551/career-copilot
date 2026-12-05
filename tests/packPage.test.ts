import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getAccessUi } from "@/app/accessFetch";
import { forgetConsent, giveConsent } from "@/app/consent";
import { profileReport } from "@/app/fitReport";
import { askPack, askPackIfTicked, createPackRunner, makePackPost } from "@/app/pack";
import { skills } from "@/fixtures/skills";
import { NEED_CODE_MESSAGE } from "@/lib/ai/accessMessages";
import { packInputFor } from "@/lib/cv/packFor";
import type { PackBuild } from "@/lib/engine/packInput";
import { PACK_TICK_NEEDED } from "@/lib/privacy/messages";
import { BULLETS_TIMEOUT_LINE, COULD_NOT_REACH_LINE, serverErrorLine } from "@/lib/saved/messages";
import { PACK_CONTACT, PACK_FAILED } from "@/lib/shell/packWording";
import { job, KEPT_WOUND, LINES, person, UNLISTED } from "./support/evidenceFixtures";
import { answer, point, question, REQUEST } from "./support/packWorld";

// CR-32: the click of the interview pack button, as plain functions: the same gate as the check and the bullets, one send, and every item checked again
// before it is shown. Every network call is a fake. Expectations by hand.

const root = (f: string) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
const ready: PackBuild = { kind: "ready", request: REQUEST, leftOut: { requirements: 0, lines: 0 } };
const memory = (ticked = true) => {
  const m = new Map<string, string>();
  const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  if (ticked) giveConsent(store);
  return store;
};
const json = (status: number, body: unknown) => vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));
const GOOD = answer({ questions: [question("How do you write SQL queries?")], ask: ["What does a week look like?"] });
const post = (f: ReturnType<typeof json>) => makePackPost({ fetch: f as unknown as typeof fetch, store: memory(false) });

afterEach(() => {
  forgetConsent(null);
  vi.restoreAllMocks();
});

describe("CR-32 what the page would send, from the report on screen", () => {
  const picks = profileReport(job(), person(), skills, UNLISTED).picks;

  it("PP1: the ward ad on the invented profile: SQL met on line 2 first, then the other lines; the verdicts as the report gives them", () => {
    const r = packInputFor("Ward Assistant", "Brindle Clinic", picks, person());
    expect(r.kind).toBe("ready");
    if (r.kind !== "ready") return;
    expect(r.request.lines.map((l) => l.n)).toEqual([2, 1, 3, 4, 5]);
    expect(r.request.requirements.map((x) => [x.result, x.lines])).toEqual([["met", [2]], ["missing", []], ["unjudged", []], ["unjudged", []], ["unjudged", []]]);
    expect(r.request.lines[0].text).toBe(LINES[1]);
  });

  it("PP2: a kept skill that is not on our list brings its line forward; no profile or a company of null", () => {
    const withWound = { ...person(), unlistedKept: [KEPT_WOUND] };
    const r = packInputFor("T", null, picks, withWound);
    expect(r.kind === "ready" && [r.request.lines.map((l) => l.n), r.request.company]).toEqual([[2, 3, 1, 4, 5], ""]);
    expect(packInputFor("T", null, picks, null).kind).toBe("nothing");
  });
});

describe("CR-32 the click", () => {
  it("PP3: without the tick nothing is sent", async () => {
    const f = json(200, { pack: GOOD, dropped: [] });
    expect(await askPackIfTicked(ready, { post: post(f), consentStore: memory(false) })).toEqual({ kind: "tick" });
    expect(f).not.toHaveBeenCalled();
    expect(PACK_TICK_NEEDED).toBe("Tick the box before you make the interview pack.");
  });

  it("PP4: ticked: one POST to /api/pack with exactly the request; what passed is shown", async () => {
    const f = json(200, { pack: GOOD, dropped: [{ part: "ask", reason: "new-name" }] });
    const out = await askPackIfTicked(ready, { post: post(f), consentStore: memory() });
    expect(out).toEqual({ kind: "shown", data: { pack: GOOD, dropped: [{ part: "ask", reason: "new-name" }], request: REQUEST, leftOut: { requirements: 0, lines: 0 } } });
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect([url, JSON.parse(String(init.body))]).toEqual(["/api/pack", REQUEST]);
  });

  it("PP5: every item is checked again on the page: a point that cites wrong words drops here too, after the route's own drops", async () => {
    const bad = answer({ questions: [question("How do you write SQL queries?", [point("Speak about the weekly report."), point("Speak about the weekly report.", 4, "Wrote SQL queries")])] });
    const out = await askPack(ready, { post: post(json(200, { pack: bad, dropped: [{ part: "gap", reason: "not-a-gap" }] })) });
    expect(out.kind === "shown" && [out.data.pack.questions[0].points.length, out.data.dropped]).toEqual([1, [{ part: "gap", reason: "not-a-gap" }, { part: "point", reason: "bad-citation" }]]);
  });

  it("PP6: nothing passed: no pack, and what was dropped is kept to say why", async () => {
    expect(await askPack(ready, { post: post(json(200, { pack: answer(), dropped: [{ part: "question", reason: "new-skill" }] })) })).toEqual({ kind: "none-passed", dropped: [{ part: "question", reason: "new-skill" }] });
  });

  it("PP7: a contact detail in a line: nothing is sent and the sentence says so", async () => {
    const f = json(200, {});
    expect(await askPackIfTicked({ kind: "contact" }, { post: post(f), consentStore: memory() })).toEqual({ kind: "failed", line: PACK_CONTACT });
    expect(f).not.toHaveBeenCalled();
  });

  it("PP8: errors: the server's sentence, a status without one, a wrong shape, an unreachable server, no answer in time", async () => {
    const busy = "The AI service is busy right now. Please try again in a minute.";
    expect(await askPack(ready, { post: post(json(429, { error: busy })) })).toEqual({ kind: "failed", line: busy });
    expect(await askPack(ready, { post: post(json(500, {})) })).toEqual({ kind: "failed", line: serverErrorLine(500) });
    expect(await askPack(ready, { post: post(json(200, { pack: { questions: "no" } })) })).toEqual({ kind: "failed", line: PACK_FAILED });
    expect(await askPack(ready, { post: post(vi.fn(async () => Promise.reject(new TypeError("offline")))) })).toEqual({ kind: "failed", line: COULD_NOT_REACH_LINE });
    expect(await askPack(ready, { post: () => new Promise(() => {}), timeoutMs: 5 })).toEqual({ kind: "failed", line: BULLETS_TIMEOUT_LINE });
  });

  it("PP9: a 401 opens the access code box of the pack", async () => {
    expect(await askPack(ready, { post: post(json(401, { error: "x" })) })).toEqual({ kind: "access" });
    expect(getAccessUi()).toEqual({ source: "pack", message: NEED_CODE_MESSAGE });
  });

  it("PP10: one call per press and none while one is waiting", async () => {
    let finish: (v: { kind: "access" }) => void = () => {};
    const ask = vi.fn(() => new Promise<{ kind: "access" }>((r) => (finish = r)));
    const runner = createPackRunner(ask);
    const first = runner.press(ready);
    expect(runner.press(ready)).toBeNull();
    finish({ kind: "access" });
    expect(await first).toEqual({ kind: "access" });
    expect(ask).toHaveBeenCalledTimes(1);
  });
});

describe("CR-32 the wiring, as source", () => {
  it("PP11: the only send is behind the gate and a click; nothing is stored or logged; the page drops the pack with the check's answers", () => {
    const logic = root("app/pack.ts");
    expect(logic.split("postJson(").length - 1).toBe(1);
    expect(logic.indexOf("sendIfAcknowledged(")).toBeGreaterThan(0);
    for (const f of ["app/pack.ts", "app/PackView.tsx", "app/PackBody.tsx", "app/demo/DemoPack.tsx"]) {
      for (const w of ["useEffect", "localStorage", "sessionStorage", "indexedDB", "document.cookie", "console."]) expect(root(f), `${f} ${w}`).not.toContain(w);
    }
    expect(root("app/PackView.tsx")).toContain("createPackRunner()");
    expect(root("app/page.tsx")).toContain("<PackProvider");
    expect(root("app/page.tsx")).toMatch(/resetKey=\{String\(generation\)\}/);
    for (const f of ["app/demo/DemoPack.tsx", "app/demo/preparedPack.ts"]) expect(root(f), f).not.toMatch(/accessFetch|postJson|from "\.\.\/pack"/);
  });
});
