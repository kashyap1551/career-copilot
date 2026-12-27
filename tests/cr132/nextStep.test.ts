// CR-132 (part 5), written before lib/v2/live/nextStep.ts. Findings F41 and F42 (docs/rounds/CR-129-issues.md): a result must offer one thing the person can do today.
// THE RULE, in this order, over the must-haves that are neither a quality nor a condition of the job:
//   no must-have -> nothing. None shown (no met, no partly), some missing and none unjudged -> "none". A missing language or place-and-hours must-have -> "ask".
//   A partly of any other kind -> "sharpen". Anything not judged -> "state". A missing one -> "missing". A partly language or place-and-hours -> "ask". All met -> "apply".
// CR-135: a number of years of experience counts with language and place-and-hours.
// Plain code from the statuses the check already gave: no AI. The expected answers below are worked out by hand from that rule.
import { describe, expect, it } from "vitest";
import { nextStep } from "@/lib/v2/live/nextStep";
import * as W from "@/lib/v2/live/nextStepWording";
import type { LiveRow } from "@/lib/v2/live/pipeline";
import type { ReqType, Status } from "@/lib/v2/verdict";

let n = 0;
const row = (status: Status, type: ReqType = "tool", more: Partial<LiveRow> = {}): LiveRow => {
  n += 1;
  return { id: `R${n}`, group: "must", type, quote: `invented requirement ${n}`, summary: `invented requirement ${n}`, status, reason: "", reasonBy: null, rule: null as unknown as LiveRow["rule"], lines: [], hints: [], ...more };
};

describe("CR-132 F41: one thing to do today", () => {
  it("NS1: no must-have, no step", () => {
    expect(nextStep([row("met", "tool", { group: "nice" })])).toBeNull();
    expect(nextStep([])).toBeNull();
  });
  it("NS2: every must-have met: apply", () => {
    expect(nextStep([row("met"), row("met", "experience")])).toEqual({ kind: "apply", row: null });
  });
  it("NS3: a partly comes before an unjudged and a missing one", () => {
    const partly = row("partly", "experience");
    expect(nextStep([row("met"), row("missing"), row("cant_tell"), partly])).toEqual({ kind: "sharpen", row: partly });
  });
  it("NS4: with no partly, what could not be judged comes before what is missing", () => {
    const unjudged = row("cant_tell", "education");
    expect(nextStep([row("met"), row("missing"), unjudged])).toEqual({ kind: "state", row: unjudged });
  });
  it("NS5: an unconfirmed row is unjudged too", () => {
    const unconfirmed = row("unconfirmed");
    expect(nextStep([row("met"), unconfirmed])).toEqual({ kind: "state", row: unconfirmed });
  });
  it("NS6: only something missing: say it if it is true", () => {
    const missing = row("missing");
    expect(nextStep([row("met"), missing])).toEqual({ kind: "missing", row: missing });
  });
  it("NS7: a missing language or place comes first: ask the employer before spending time", () => {
    const language = row("missing", "language");
    expect(nextStep([row("met"), row("partly"), language])).toEqual({ kind: "ask", row: language });
    const place = row("missing", "logistics");
    expect(nextStep([row("met"), place])).toEqual({ kind: "ask", row: place });
  });
  it("NS8: a place met in part, and nothing else open: ask", () => {
    const place = row("partly", "logistics");
    expect(nextStep([row("met"), place])).toEqual({ kind: "ask", row: place });
  });
  it("NS9: nothing shown at all: said plainly, with no single row picked out", () => {
    expect(nextStep([row("missing", "experience"), row("missing", "experience"), row("missing", "language")])).toEqual({ kind: "none", row: null });
  });
  it("NS10: nothing judged at all: state the first", () => {
    const first = row("cant_tell");
    expect(nextStep([first, row("cant_tell")])).toEqual({ kind: "state", row: first });
  });
  it("NS11: qualities and conditions of the job are never picked", () => {
    expect(nextStep([row("met"), row("cant_tell", "quality"), row("cant_tell", "logistics", { rule: "condition" as LiveRow["rule"] })])).toEqual({ kind: "apply", row: null });
  });
});

describe("CR-132: the sentences, letter for letter (DRAFT, docs/v2/DRAFT-SENTENCES.md N1 to N7)", () => {
  it("NS12", () => {
    expect(W.NEXT_TITLE).toBe("What you can do today");
    expect(W.NEXT_STEP.apply("")).toBe("You meet every must-have. Read the CV lines under each one once, then apply.");
    expect(W.NEXT_STEP.ask("Fluent German")).toBe("“Fluent German” is a must-have that one evening will not change. Ask the employer whether it is fixed before you spend time on the application.");
    expect(W.NEXT_STEP.sharpen("Excel")).toBe("“Excel” is met only in part. If there is more to say than your CV says, add one line that says it. Write only what is true.");
    expect(W.NEXT_STEP.state("A degree")).toBe("The check could not judge “A degree”. If you have it, say so in plain words on your CV. Write only what is true.");
    expect(W.NEXT_STEP.missing("SAP")).toBe("Your CV does not show “SAP”. If you have done it, add a line that says where. If you have not, do not write that you have.");
    expect(W.NEXT_STEP.none("")).toBe("None of this ad’s must-haves was found on your CV. If you do have some, your CV does not say so yet: add them. If you do not, an ad where you meet more is likely a better use of today.");
  });
  // second walk (CR-135): a new graduate was told to "add one line" for a five-year requirement
  it("NS9: a number of years is not something one evening changes: ask, do not add a line", () => {
    const years = row("partly", "experience", { quote: "5 years of experience as a data analyst" });
    expect(nextStep([row("met"), years])).toEqual({ kind: "ask", row: years });
    const jahre = row("partly", "experience", { quote: "3 Jahre Berufserfahrung" });
    const other = row("partly", "tool");
    expect(nextStep([jahre, other])).toEqual({ kind: "sharpen", row: other }); // an ordinary partly still comes first
    expect(nextStep([jahre])).toEqual({ kind: "ask", row: jahre });
  });
});
