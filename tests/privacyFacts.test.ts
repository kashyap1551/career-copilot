import { describe, expect, it } from "vitest";
import { FACTS, type Fact } from "@/lib/privacy/facts";
import { WORDING_APPROVED_ON } from "@/lib/privacy/messages";

// Step 9.3, stage 2.2 (docs/PLAN-9.3.md section 3 and amendments A2, A3, A13): the facts the privacy page may state, and the two gates.
// Written BEFORE lib/privacy/facts.ts and lib/privacy/messages.ts exist (red first, then green).
//
// HAND-WORKED EXPECTATIONS (CR-13: the owner brought and approved the five open facts on 2026-12-04, and one new open point, U3b; CR-14, the same
// day: U4b is observed, not quoted, and U4c, how long the firewall records are kept, was new and open; CR-16: the reviewer checked U3b and U4c on
// 2026-12-04 in the owner's browser and the owner approved the words as written, so both are confirmed, observed):
//  The facts, in this order (id: status, kind):
//    U1 confirmed, quoted; U2a confirmed, quoted; U2b confirmed, observed; U3 confirmed, quoted; U3b confirmed, observed; U4a confirmed, observed;
//    U4b confirmed, observed; U4c confirmed, observed; U5 confirmed, observed; U6 confirmed, observed; U9 confirmed, observed.   That is 11 facts:
//    11 confirmed, 0 not.
//  F1  every fact has exactly the keys id, status, words, source, date, plus kind when it is confirmed; the ids are the 11 above in that order.
//  F2  a not-confirmed fact has the fixed sentence as `words` (pinned below), no kind, source "" and date ""; a confirmed fact has a kind that is
//      "quoted" or "observed", non-empty words and source, and a real ISO date YYYY-MM-DD; the 11 confirmed facts are pinned word for word, with
//      the kind, the source and the date (2026-11-25 for U2a, U2b, U4a, U9; 2026-12-04 for U1, U3, U3b, U4b, U4c, U5, U6).
//  F3  THE GATE (skipped unless PRIVACY_GATE=1): fails while any fact is not-confirmed, and names the ids. Today no fact is open, so it passes.
//  F4  THE GATE (skipped unless PRIVACY_GATE=1): fails while WORDING_APPROVED_ON is null. Today it is 2026-12-04, so it passes.
//
// COUNTS: this file has 4 tests: F1 and F2 run and pass; F3 and F4 are skipped in a normal run.

// No fact is open since CR-16. A fact that becomes open again is pinned here with its fixed sentence.
const NOT_CONFIRMED: Record<string, string> = {};

const CONFIRMED: Record<string, { kind: string; source: string; date: string; words: string }> = {
  U1: {
    kind: "quoted",
    source: "Groq Trust Center (trust.groq.com/faq), answer to 'How long is customer data retained?'",
    date: "2026-12-04",
    words: "Groq does not use customer data to train any models for Groq’s own purposes.",
  },
  U3: {
    kind: "quoted",
    source: "Groq Trust Center (trust.groq.com/faq), answer to 'Where are Groq’s data centers located?'",
    date: "2026-12-04",
    words: "Groq currently has data centers in the United States, Australia, Canada, Finland, and Saudi Arabia.",
  },
  U3b: {
    kind: "observed",
    source:
      "Groq Trust Center (trust.groq.com/faq), answer to 'Does Groq agree to data residency or data processing in a particular country or region only?'; the Groq console, Settings, Billing, Plans, shows Free as the current plan",
    date: "2026-12-04",
    words:
      "Groq’s Trust Center says that “Enterprise tier customers can work with Groq to call regional API endpoints to process customer data in available countries or regions.” This site uses Groq’s free plan, so it cannot choose which of these data centers handles your text.",
  },
  U4c: {
    kind: "observed",
    source:
      "Vercel dashboard, project career-copilot, Firewall, time range menu (Live, Past Hour, Past Day; Past 3, 7, 14 and 30 Days marked Observability Plus, a paid add-on); Vercel documentation, Firewall Observability (vercel.com/docs/vercel-firewall/firewall-observability, last updated 2026-09-10), which gives no retention period",
    date: "2026-12-04",
    words:
      "On the plan this site uses, the hosting service’s firewall view shows at most the past day; longer views, up to 30 days, need a paid add-on this site does not have. Its documentation on this view does not say how long it keeps these records.",
  },
  U4b: {
    kind: "observed",
    source: "Vercel documentation, Runtime Logs, section Limits (vercel.com/docs/logs/runtime, last updated 2026-08-28); the plan is shown as Hobby in the Vercel dashboard",
    date: "2026-12-04",
    words: "The hosting service’s documentation lists the retention of runtime logs as “1 hour of logs” on the Hobby plan, the plan this site uses.",
  },
  U5: {
    kind: "observed",
    source: "Vercel dashboard, project career-copilot, Settings, Functions, Function Region",
    date: "2026-12-04",
    words: "Our server code runs in the hosting service’s Washington, D.C., USA (East) region (iad1).",
  },
  U6: {
    kind: "observed",
    source: "Vercel dashboard, project career-copilot, Analytics (shows Enable) and Speed Insights (not set up); live check F3 of docs/MANUAL-CHECK-9.3.md: no analytics request",
    date: "2026-12-04",
    words: "No analytics code is in this app, and the hosting service’s own Web Analytics and Speed Insights are not switched on for this site.",
  },
  U2a: {
    kind: "quoted",
    source: "Groq console, Data Controls page, as shown in our account",
    date: "2026-11-25",
    words:
      "Starting October 15, 2025, Groq may store inputs and outputs for up to 30 days, strictly for purposes of maintaining system reliability and compliance. Enable to opt out of storing input and output data.",
  },
  U2b: {
    kind: "observed",
    source: "Groq console, Data Controls page",
    date: "2026-11-25",
    words: "In the Groq console, Zero Data Retention for inference calls (the setting called Inference APIs ZDR) is switched on for our account.",
  },
  U4a: {
    kind: "observed",
    source: "Vercel dashboard: the Logs request detail and the Firewall Traffic view",
    date: "2026-11-25",
    words:
      "For each request the hosting service (Vercel) logs the time, the method, the path, the status, the host, your browser's user agent text, a request ID and the receiving location. Its firewall view also shows the visitor's IP address, country, network provider and browser type.",
  },
  U9: {
    kind: "observed",
    source: "Vercel Firewall rule api-rate-limit, checked live",
    date: "2026-11-25",
    words:
      "To limit abuse, the hosting service counts requests to paths that start with /api/ for each IP address in 60-second windows, and refuses a request with 'Too Many Requests' (429) after 10.",
  },
};

const ORDER = ["U1", "U2a", "U2b", "U3", "U3b", "U4a", "U4b", "U4c", "U5", "U6", "U9"];
const isRealIsoDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
const gate = process.env.PRIVACY_GATE === "1";

describe("the facts the privacy page may state (PLAN-9.3 section 3, A2, A3, A13)", () => {
  it("F1: every fact has the shape, and the ids are the eleven in order", () => {
    expect(FACTS.map((f) => f.id)).toEqual(ORDER);
    for (const f of FACTS) {
      const keys = Object.keys(f).sort();
      const expected = f.status === "confirmed" ? ["date", "id", "kind", "source", "status", "words"] : ["date", "id", "source", "status", "words"];
      expect(keys, f.id).toEqual(expected);
      expect(["confirmed", "not-confirmed"], f.id).toContain(f.status);
      for (const k of ["id", "words", "source", "date"] as const) expect(typeof f[k], `${f.id}.${k}`).toBe("string");
    }
  });

  it("F2: a not-confirmed fact has the fixed sentence and nothing else; a confirmed fact has kind, words, source and a real date", () => {
    const confirmed = FACTS.filter((f) => f.status === "confirmed").map((f) => f.id);
    expect(confirmed).toEqual(["U1", "U2a", "U2b", "U3", "U3b", "U4a", "U4b", "U4c", "U5", "U6", "U9"]);
    for (const f of FACTS as Fact[]) {
      if (f.status === "not-confirmed") {
        expect(f.words, `${f.id} words`).toBe(NOT_CONFIRMED[f.id]);
        expect("kind" in f, `${f.id} has no kind`).toBe(false);
        expect(f.source, `${f.id} source`).toBe("");
        expect(f.date, `${f.id} date`).toBe("");
      } else {
        const want = CONFIRMED[f.id];
        expect(want, `${f.id} is a known confirmed fact`).toBeDefined();
        expect(["quoted", "observed"], `${f.id} kind`).toContain(f.kind);
        expect(f.kind, `${f.id} kind`).toBe(want.kind);
        expect(f.words.trim(), `${f.id} words`).not.toBe("");
        expect(f.source.trim(), `${f.id} source`).not.toBe("");
        expect(isRealIsoDate(f.date), `${f.id} date ${f.date}`).toBe(true);
        expect(f.words, `${f.id} words`).toBe(want.words);
        expect(f.source, `${f.id} source`).toBe(want.source);
        expect(f.date, `${f.id} date`).toBe(want.date);
      }
    }
    expect(Object.keys(NOT_CONFIRMED).sort()).toEqual(FACTS.filter((f) => f.status === "not-confirmed").map((f) => f.id).sort());
  });

  // THE GATE. Run before any other person's CV goes through the live page and before the link is shared for AI use (PLAN-9.3 A1, A7):
  //   PRIVACY_GATE=1 npx vitest run tests/privacyFacts.test.ts
  it.skipIf(!gate)("F3 (GATE): every fact is confirmed", () => {
    const open = FACTS.filter((f) => f.status !== "confirmed").map((f) => f.id);
    expect(open, `facts still not confirmed: ${open.join(", ")}`).toEqual([]);
  });

  it.skipIf(!gate)("F4 (GATE): the owner has approved the wording", () => {
    expect(WORDING_APPROVED_ON, "WORDING_APPROVED_ON is null: the owner has not approved the wording yet").not.toBeNull();
  });
});
