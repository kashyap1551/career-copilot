import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/bullets/route";
import { CODE, DENIED, METHODS, realFetch, state, stubFetch, setUp, tearDown, type Spies } from "./checkRouteKit";

// CR-12 B1: /api/bullets held to the same proofs as the routes of main (tests/logHygiene.test.ts L5, tests/logHygieneCheck.test.ts CR9 and CR10,
// tests/checkContactRefusal.test.ts). The real route, the real writeBullets, the real generateText and the real Groq provider run; only globalThis.fetch is
// replaced by a fake (no network, a dummy key). Invented data only, with the reserved fake contact details.
//
// HAND-WORKED EXPECTATIONS (from the route's order: kill switch, access code, body, schema, writer; and the AI SDK's 1 try + 2 retries)
//  RL1  a CV line holds MARKER-9731. The fake answers 500: 3 fetch calls, the marker once in each body; status 502; the marker in no answer; console.error
//       once with the one argument "bullets: AI service error, status 500"; log, info, warn, debug and process.emitWarning 0 calls. Then 429: 3 calls, status
//       429, the busy sentence of the other routes, one log "bullets: AI service error, status 429".
//  RL2  seven hostile bodies (marker MARKER-5521): 1 malformed JSON and 2 an empty body: 400, the route's "Send JSON like" sentence; 3 a JSON array and 4 a
//       JSON string: 400, Zod's own "expected object" sentence; 5 {"pairs":123} and 6 an object without pairs: 400, "Send the pairs as a list."; 7 malformed
//       JSON and no access header: 401. Nothing rejects, nothing is logged, the marker is in no answer, and 0 fetch calls in all.
//  RL3  a CV line with an email address, with a phone number, or with a web link: 400 with the sentence of /api/cv, 0 fetch calls, nothing logged.

const MARKER = "MARKER-9731";
const HOSTILE = "MARKER-5521";
const SEND_JSON = 'Send JSON like { "pairs": [ { "id": 1, "requirement": "...", "line": "..." } ] }.';
const LINE = "Stitched torn sails and spliced new rope on two sloops";
const body = (line: string) => ({ pairs: [{ id: 1, requirement: "Mends sails and rigging", line }] });

function post(b: unknown, opts: { code?: string | null; raw?: string } = {}): Request {
  const headers: Record<string, string> = { "content-type": "application/json" };
  const code = opts.code === undefined ? CODE : opts.code;
  if (code !== null) headers["x-access-code"] = code;
  return new Request("http://localhost/api/bullets", { method: "POST", headers, body: opts.raw !== undefined ? (opts.raw === "" ? undefined : opts.raw) : JSON.stringify(b) });
}

let spies: Spies;
let emitWarning: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  vi.useFakeTimers();
  ({ spies, emitWarning } = setUp());
});
afterEach(() => {
  vi.useRealTimers();
  tearDown();
  globalThis.fetch = realFetch;
});

const everythingLogged = () => JSON.stringify([...METHODS.map((m) => spies[m].mock.calls), emitWarning.mock.calls]);
const NOTHING = JSON.stringify([...METHODS.map(() => []), []]);

async function drive(started: Promise<Response>): Promise<Response> {
  await vi.advanceTimersByTimeAsync(10_000);
  return started;
}

describe("CR-12 B1: /api/bullets handles errors, logs and hostile bodies like the other AI routes", () => {
  it("RL1: a failing call (500, then 429) logs only the fixed line, after 3 tries, with the marker in every body and in no answer or log", async () => {
    for (const [status, answered, line] of [
      [500, 502, "bullets: AI service error, status 500"],
      [429, 429, "bullets: AI service error, status 429"],
    ] as const) {
      for (const m of METHODS) spies[m].mockClear();
      stubFetch(null, status, MARKER);
      const res = await drive(POST(post(body(`${LINE} ${MARKER}`))));
      expect(res.status).toBe(answered);
      expect(res.headers.get("Cache-Control")).toBe("no-store");
      const text = JSON.stringify(await res.json());
      expect(text).not.toContain(MARKER);
      if (status === 429) expect(JSON.parse(text)).toEqual({ error: "The AI service is busy right now. Please try again in a minute." });
      expect(state.bodies).toHaveLength(3);
      for (const b of state.bodies) expect(b.split(MARKER).length - 1).toBe(1);
      expect(spies.error.mock.calls).toEqual([[line]]);
      for (const m of ["log", "info", "warn", "debug"] as const) expect(spies[m].mock.calls, `console.${m}`).toEqual([]);
      expect(emitWarning.mock.calls).toEqual([]);
    }
  });

  it("RL2: seven hostile bodies get a fixed error, never a rejection, a log line or an echo of the text", async () => {
    const CASES: { body: string; header: boolean; status: number; error: RegExp | string }[] = [
      { body: `${HOSTILE}{not json`, header: true, status: 400, error: SEND_JSON },
      { body: "", header: true, status: 400, error: SEND_JSON },
      { body: JSON.stringify([HOSTILE]), header: true, status: 400, error: /^Invalid input: expected object, received array$/ },
      { body: JSON.stringify(HOSTILE), header: true, status: 400, error: /^Invalid input: expected object, received string$/ },
      { body: '{"pairs":123}', header: true, status: 400, error: "Send the pairs as a list." },
      { body: JSON.stringify({ other: HOSTILE }), header: true, status: 400, error: "Send the pairs as a list." },
      { body: `${HOSTILE}{not json`, header: false, status: 401, error: DENIED },
    ];
    stubFetch(null, 500, MARKER);
    for (const [i, c] of CASES.entries()) {
      const res = await POST(post(null, { code: c.header ? CODE : null, raw: c.body }));
      const text = await res.text();
      expect(res.status, `case ${i + 1}`).toBe(c.status);
      expect(res.headers.get("Cache-Control"), `case ${i + 1}`).toBe("no-store");
      const error = (JSON.parse(text) as { error: string }).error;
      if (typeof c.error === "string") expect(error, `case ${i + 1}`).toBe(c.error);
      else expect(error, `case ${i + 1}`).toMatch(c.error);
      expect(text, `case ${i + 1}`).not.toContain(HOSTILE);
    }
    expect(everythingLogged()).toBe(NOTHING);
    expect(state.bodies).toHaveLength(0);
  });

  it("RL3: a CV line that still holds a contact detail is refused and nothing reaches the AI service", async () => {
    stubFetch(null, 500, MARKER);
    for (const detail of ["jane.sample@example.com", "+49 30 0000000", "www.example.org/jane"]) {
      const res = await POST(post(body(`${LINE}, ${detail}`)));
      expect(res.status, detail).toBe(400);
      expect(await res.json()).toEqual({ error: "Remove email addresses, phone numbers and links before sending." });
    }
    expect(state.bodies).toHaveLength(0);
    expect(everythingLogged()).toBe(NOTHING);
  });
});
