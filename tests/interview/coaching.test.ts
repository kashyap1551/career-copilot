import { describe, expect, it } from "vitest";
import { hintOf } from "@/lib/v2/interview/hint";
import { INTERVIEW_INSTRUCTIONS } from "@/lib/v2/interview/plan";

// CR-107 (2): a coaching phrase, "Talk about how you <words of the line>", may pass as a hint, and nothing wider. Everything that held before still holds (tests/interview/hints.test.ts is not edited). The CV lines
// and the requirements are INVENTED here. Expected results worked BY HAND: every word after "how you" must be a word of the line (by stem) or an asking word; a name or a number must be on the line;
// "you" may stand once, straight after "how"; "I", "my", "we" and a second "you" are refused.
const LINE = "Prioritised features with RICE and MoSCoW";
const REQ = "Experience prioritising a product backlog";

describe("CR-107: the coaching phrase", () => {
  it.each([
    ["Talk about how you prioritised features (RICE, MoSCoW)"],
    ["Talk about how you prioritised features with RICE and MoSCoW"],
    ["Explain how you prioritised features with RICE"],
    ["Describe how you prioritised features"],
    ["Walk through how you prioritised features"],
  ])("C1: %j is kept beside the line", (hint) => {
    expect(hintOf(hint, LINE, REQ)).toBe(hint);
  });

  it.each([
    ["a name that is not on the line", "Prioritised features with RICE", "Talk about how you prioritised features (RICE, MoSCoW)"],
    ["a verb the line does not have", "Planned the roadmap with RICE and MoSCoW", "Talk about how you prioritised features (RICE, MoSCoW)"],
    ["a number that is not on the line", LINE, "Talk about how you prioritised 40 features"],
    ["a team the line does not name", "Led weekly planning", "Talk about how you led a team of five"],
    ["a result the line does not state", LINE, "Talk about how you prioritised features and doubled the sign-ups"],
    ["a second you", LINE, "Talk about how you prioritised features, and you led the team"],
    ["you your", LINE, "Talk about how you prioritised your features"],
    ["the first person", LINE, "Talk about how I prioritised features"],
    ["we", LINE, "Talk about how we prioritised features"],
    ["would", LINE, "Talk about how you would prioritise features"],
    ["no opener", LINE, "How you prioritised features"],
    ["another opener", LINE, "Boast about how you prioritised features"],
    ["you before how", LINE, "Talk about you and how you prioritised features"],
    ["a word of the requirement only", "Prioritised features with RICE", "Talk about how you prioritised the backlog"],
  ])("C2: %s is refused", (_, line, hint) => {
    expect(hintOf(hint, line, REQ)).toBeNull();
  });

  it("C3: the old shapes stay: the plain hint, the reflection, and the refusal of a bare you", () => {
    expect(hintOf("Describe the features prioritised with RICE and MoSCoW", LINE, REQ)).toBe("Describe the features prioritised with RICE and MoSCoW");
    expect(hintOf("If asked how the order was decided, say how you would decide", LINE, REQ)).toBe("If asked how the order was decided, say how you would decide");
    expect(hintOf("Describe what you prioritised", LINE, REQ)).toBeNull();
  });

  it("C4: the instruction text tells the model about the shape, with the owner's example", () => {
    expect(INTERVIEW_INSTRUCTIONS).toContain("Talk about how you prioritised features (RICE, MoSCoW)");
  });
});
