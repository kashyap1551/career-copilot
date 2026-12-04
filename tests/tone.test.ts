import { describe, expect, it } from "vitest";
import { fitLabelText } from "@/app/skillsOnly";
import { toneOfLabel, toneOfStatus } from "@/app/tone";

// ST-3: which of the four calm status colours goes with a fit label or a requirement row. Colour only: the words stay beside it. The labels are
// built by the app's own fitLabelText; the colour for each is written here by hand: Strong and Good: "good"; Stretch: "part"; Long shot: "gap";
// "At best ..." (some must-haves were not judged) and "No level (...)": "unsure".

const label = (level: string, unjudged = 0) => fitLabelText(level, null, "skills only", unjudged, "list");

describe("ST-3: status colours", () => {
  it("TN1: the four levels", () => {
    expect([label("Strong"), label("Good"), label("Stretch"), label("Long shot")].map(toneOfLabel)).toEqual(["good", "good", "part", "gap"]);
  });

  it("TN2: 'At best' and 'No level' are unsure; a Long shot with unjudged must-haves keeps its name and its colour", () => {
    expect(label("Strong", 1).startsWith("At best Strong")).toBe(true);
    expect(toneOfLabel(label("Strong", 1))).toBe("unsure");
    expect(toneOfLabel(label("Stretch", 2))).toBe("unsure");
    expect(toneOfLabel(label("Long shot", 2))).toBe("gap");
    for (const noLevel of ["no-requirements", "no-must-have-judgeable", "no-skills"] as const) expect(toneOfLabel(fitLabelText("Strong", noLevel, "skills only", 0, "list"))).toBe("unsure");
  });

  it("TN3: anything else is unsure, never good", () => {
    for (const x of ["", "Goodish", "Strongest", "something new"]) expect(toneOfLabel(x)).toBe("unsure");
  });

  it("TN4: a requirement row", () => {
    expect((["met", "missing", "unlisted"] as const).map(toneOfStatus)).toEqual(["good", "gap", "unsure"]);
  });
});
