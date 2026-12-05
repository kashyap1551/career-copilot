import { describe, expect, it } from "vitest";
import type { SummaryPick } from "@/app/summary";
import { buildPackRequest, PACK_MAX_LINES, PACK_MAX_REQUIREMENTS } from "@/lib/engine/packInput";
import { packRequestSchema } from "@/lib/schemas/pack";

// CR-32 (docs/PLAN-INTERVIEW-PACK.md section 2): what one interview pack sends. Every expectation worked out by hand. Invented text; the only
// contact details are the reserved fakes.

const pick = (quote: string, importance: "must" | "nice", state: SummaryPick["state"], lines: number[] = []): SummaryPick => ({ quote, importance, state, lines });
const base = { title: "Report Analyst", company: "Imaginary Harbour Ltd" };
const L = ["Line one text", "Line two text", "Line three text", "Line four text", "", "Line six text", "Line seven text", "Line eight text"];
const PICKS = [pick("Nice A", "nice", "met", [7]), pick("Must B", "must", "met", [4, 2]), pick("Must C", "must", "missing"), pick("Must D", "must", "unjudged")];
const ready = (r: ReturnType<typeof buildPackRequest>) => {
  expect(r.kind).toBe("ready");
  return r as Extract<ReturnType<typeof buildPackRequest>, { kind: "ready" }>;
};

describe("CR-32 the request builder: order", () => {
  const r = () => ready(buildPackRequest({ ...base, picks: PICKS, cvLines: L, skillLines: [6, 4] }));

  it("PI1: requirements: must-haves first, then the ad's order, numbered from 1, with what the report found and its lines", () => {
    expect(r().request.requirements).toEqual([
      { id: 1, text: "Must B", importance: "must", result: "met", lines: [4, 2] },
      { id: 2, text: "Must C", importance: "must", result: "missing", lines: [] },
      { id: 3, text: "Must D", importance: "must", result: "unjudged", lines: [] },
      { id: 4, text: "Nice A", importance: "nice", result: "met", lines: [7] },
    ]);
  });

  it("PI2: CV lines: the cited ones first (4, 2, then the nice-to-have's 7), then the kept skills' (6), then the rest in order; the empty line 5 is skipped; real numbers", () => {
    expect(r().request.lines.map((l) => l.n)).toEqual([4, 2, 7, 6, 1, 3, 8]);
    expect(r().request.lines[0]).toEqual({ n: 4, text: "Line four text" });
    expect(r().leftOut).toEqual({ requirements: 0, lines: 0 });
    expect([r().request.title, r().request.company]).toEqual(["Report Analyst", "Imaginary Harbour Ltd"]);
  });

  it("PI3: what is built is accepted by the route's own schema", () => {
    expect(packRequestSchema.safeParse(r().request).success).toBe(true);
  });
});

describe("CR-32 the request builder: caps", () => {
  it("PI4: the caps are 12 requirements and 30 lines", () => {
    expect([PACK_MAX_REQUIREMENTS, PACK_MAX_LINES]).toEqual([12, 30]);
  });

  it("PI5: 14 must-haves and a nice-to-have: the first 12 must-haves, 3 left out and counted", () => {
    const picks = [pick("N", "nice", "missing"), ...Array.from({ length: 14 }, (_, i) => pick(`M${i + 1}`, "must", "missing"))];
    const r = ready(buildPackRequest({ ...base, picks, cvLines: ["A line"], skillLines: [] }));
    expect(r.request.requirements.map((x) => x.text)).toEqual(Array.from({ length: 12 }, (_, i) => `M${i + 1}`));
    expect(r.leftOut.requirements).toBe(3);
  });

  it("PI6: 35 lines, the 35th cited: it goes first, then 1 to 29; 5 left out and counted", () => {
    const cv = Array.from({ length: 35 }, (_, i) => `Invented line ${i + 1}`);
    const r = ready(buildPackRequest({ ...base, picks: [pick("M", "must", "met", [35])], cvLines: cv, skillLines: [] }));
    expect(r.request.lines.map((l) => l.n)).toEqual([35, ...Array.from({ length: 29 }, (_, i) => i + 1)]);
    expect(r.leftOut.lines).toBe(5);
    expect(packRequestSchema.safeParse(r.request).success).toBe(true);
  });

  it("PI7: texts are put on one line and cut: a CV line to 200, a requirement to 300, the title to 150, the company to 50", () => {
    const r = ready(buildPackRequest({ title: "t".repeat(200), company: "c".repeat(80), picks: [pick(`q ${"r".repeat(400)}`, "must", "met", [1])], cvLines: [`Wrote\n   many ${"w".repeat(300)}`], skillLines: [] }));
    expect([r.request.title.length, r.request.company.length, r.request.requirements[0].text.length, r.request.lines[0].text.length]).toEqual([150, 50, 300, 200]);
    expect(r.request.lines[0].text.startsWith("Wrote many w")).toBe(true);
    expect(packRequestSchema.safeParse(r.request).success).toBe(true);
  });
});

describe("CR-32 the request builder: what is never sent", () => {
  const one = (line: string) => buildPackRequest({ ...base, picks: [pick("M", "must", "missing")], cvLines: ["Wrote reports", line], skillLines: [] }).kind;

  it("PI8: a CV line with an email address, a phone number or a web link: nothing is built", () => {
    expect(one("Write to jane.sample@example.com")).toBe("contact");
    expect(one("Call +49 30 0000000")).toBe("contact");
    expect(one("See https://example.org/jane")).toBe("contact");
  });

  it("PI9: also when the address stands past the cut", () => {
    expect(one(`${"x ".repeat(110)}jane.sample@example.com`)).toBe("contact");
  });

  it("PI10: a contact detail in a line that is not sent (past the cap) refuses nothing; one in the ad's words goes as it is", () => {
    const cv = [...Array.from({ length: 30 }, (_, i) => `Invented line ${i + 1}`), "Write to jane.sample@example.com"];
    expect(buildPackRequest({ ...base, picks: [pick("M", "must", "missing")], cvLines: cv, skillLines: [] }).kind).toBe("ready");
    const r = ready(buildPackRequest({ ...base, picks: [pick("Write to recruiter@example.org", "must", "missing")], cvLines: ["A line"], skillLines: [] }));
    expect(r.request.requirements[0].text).toBe("Write to recruiter@example.org");
  });

  it("PI11: no CV line, or no requirement: there is nothing to make a pack from", () => {
    expect(buildPackRequest({ ...base, picks: PICKS, cvLines: ["", "  "], skillLines: [] }).kind).toBe("nothing");
    expect(buildPackRequest({ ...base, picks: [], cvLines: L, skillLines: [] }).kind).toBe("nothing");
  });

  it("PI12: the request holds exactly these parts", () => {
    expect(Object.keys(ready(buildPackRequest({ ...base, picks: PICKS, cvLines: L, skillLines: [] })).request).sort()).toEqual(["address", "company", "language", "lines", "requirements", "title"]); // CR-33
  });
});

describe("CR-33 the request builder: language and address by code", () => {
  const voice = (quotes: string[]) => {
    const r = ready(buildPackRequest({ ...base, picks: quotes.map((q) => pick(q, "must", "missing")), cvLines: ["A line"], skillLines: [] }));
    expect(packRequestSchema.safeParse(r.request).success).toBe(true);
    return [r.request.language, r.request.address];
  };
  it("PI13: an English ad, a German ad that says 'du', a German ad that says 'Sie'; the title does not count", () => {
    expect(voice(["You write SQL queries.", "You know the tools of the team."])).toEqual(["en", null]);
    expect(voice(["Du legst Bestellungen an.", "Du hast Erfahrung mit SAP."])).toEqual(["de", "du"]);
    expect(voice(["Sie legen Bestellungen an.", "Ihre Kenntnisse in Excel sind sicher."])).toEqual(["de", "Sie"]);
  });
});
