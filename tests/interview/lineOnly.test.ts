import { describe, expect, it } from "vitest";
import { checkInterview } from "@/lib/v2/interview/check";
import { planSlots, type PrepTarget } from "@/lib/v2/interview/plan";

// CR-117: when the hint rule (CR-91, hint.ts) refuses only the HINT, the point is not dropped: the CV line is shown on its own, with no hint (say: null). This changes the CR-91 rule "a point is the line AND its hint".
// The line is the CV's own text, so it adds no claim. What stays: a quote that is not in its line, a line that is not there and the same line twice are still dropped and counted.
// Written BEFORE the code changed. The CR-110 N2 case (German CV, English hints; the saved raw answers of local-data/cr110, invented pairs): Q1 (L13), Q2 (L5, L6) and Q4 (L6, L8) now show their lines.

const LINES = [
  { id: "L5", text: "Disponent, Nordwerk Spedition GmbH, 04/2019 - heute" },
  { id: "L6", text: "- Plane täglich die Touren für 22 Lkw in der Region Hannover und halte die Lieferzeiten ein" },
  { id: "L8", text: "- Habe die Tourenliste in Excel so umgebaut, dass sie die Leerfahrten zählt; die Leerfahrten sanken um ein Fünftel" },
  { id: "L9", text: "- Schule neue Fahrer in der Ladungssicherung" },
  { id: "L13", text: "Kaufmann für Spedition und Logistikdienstleistung, Handelskammer Hannover, 2012 - 2015" },
];
const TITLE = "Disponent (m/w/d) Stückgut";
const target = (quote: string, summary: string, status: PrepTarget["status"] = "met"): PrepTarget => ({ id: "R1", group: "must", status, quote, summary });
const ask = (outline: { line: string; quote: string; say: string }[], t = target("Sie planen die tägliche Tour für unsere Fahrzeuge", "tägliche Touren für Fahrzeuge planen")) =>
  checkInterview({ items: [{ slot: "Q1", question: "How do you go about planning the daily tour for a group of vehicles, and what do you look at first?", outline }] }, planSlots([t]), LINES, TITLE);
const shown = (outline: Parameters<typeof ask>[0]) => ask(outline).items[0]?.outline.map((o) => [o.id, o.say]);
const line = (id: string) => LINES.find((l) => l.id === id)!.text;

describe("CR-117: a line whose hint is refused is shown without the hint (CR-110 N2)", () => {
  it("N1: Q1, the training line: shown, no hint", () => {
    const out = ask([{ line: "L13", quote: "Kaufmann für Spedition und Logistikdienstleistung", say: "Describe the training as Kaufmann für Spedition und Logistikdienstleistung, Handelskammer Hannover, 2012 - 2015" }]);
    expect(out.items[0].outline).toEqual([{ id: "L13", text: line("L13"), say: null }]);
    expect(out.rejected).toBe(0);
  });
  it("N2: Q2, two lines: both shown, no hints", () => {
    const out = ask([
      { line: "L5", quote: "Disponent, Nordwerk Spedition GmbH", say: "Describe the role as Disponent at Nordwerk Spedition GmbH, 04/2019 - heute" },
      { line: "L6", quote: "Plane täglich die Touren für 22 Lkw", say: "Talk about how you plan the daily tours for 22 Lkw in the region Hannover" },
    ]);
    expect(out.items[0].outline).toEqual([
      { id: "L5", text: line("L5"), say: null },
      { id: "L6", text: line("L6"), say: null },
    ]);
    expect(out.rejected).toBe(0);
  });
  it("N3: Q4, two lines: both shown, no hints", () => {
    expect(
      shown([
        { line: "L6", quote: "Plane täglich die Touren für 22 Lkw", say: "Explain how you plan the daily tours for 22 Lkw in the region Hannover" },
        { line: "L8", quote: "die Tourenliste in Excel so umgebaut", say: "Talk about how you rebuilt the Tourenliste in Excel to count the Leerfahrten" },
      ]),
    ).toEqual([["L6", null], ["L8", null]]);
  });
  it("N4: a point whose hint passes keeps its hint, beside one that has none", () => {
    expect(
      shown([
        { line: "L6", quote: "halte die Lieferzeiten ein", say: "Talk about how you keep the Lieferzeiten in the region Hannover" },
        { line: "L8", quote: "die Leerfahrten sanken um ein Fünftel", say: "Say the Leerfahrten sanken um ein Fünftel" },
      ]),
    ).toEqual([["L6", null], ["L8", "Say the Leerfahrten sanken um ein Fünftel"]]);
  });
  it("N5: the words of the refused hint are nowhere in what is shown: only the CV's own line, and no claim", () => {
    const out = ask([{ line: "L9", quote: "Schule neue Fahrer in der Ladungssicherung", say: "Talk about how you train new Fahrer in der Ladungssicherung and led 30 people" }]);
    const text = JSON.stringify(out.items[0].outline);
    expect(text).not.toMatch(/train|led 30/);
    expect(out.items[0].outline).toEqual([{ id: "L9", text: line("L9"), say: null }]);
  });
  it("N6: an empty hint, or a hint in the first person, also leaves the line (the line is real; the hint is not shown)", () => {
    expect(shown([{ line: "L9", quote: "Schule neue Fahrer", say: "" }])).toEqual([["L9", null]]);
    expect(shown([{ line: "L9", quote: "Schule neue Fahrer", say: "I trained new drivers" }])).toEqual([["L9", null]]);
  });
});

describe("CR-117: what is still dropped, and counted", () => {
  it("D1: a quote that is not in its line", () => {
    const out = ask([{ line: "L9", quote: "Leitete ein Team von 30 Fahrern", say: "Describe the team" }]);
    expect(out.items[0].outline).toEqual([]);
    expect(out.rejected).toBe(1);
  });
  it("D2: a line that is not there", () => {
    const out = ask([{ line: "L99", quote: "Schule neue Fahrer", say: "Say Schule neue Fahrer" }]);
    expect(out.items[0].outline).toEqual([]);
    expect(out.rejected).toBe(1);
  });
  it("D3: the same line twice: the second is dropped and counted", () => {
    const out = ask([
      { line: "L9", quote: "Schule neue Fahrer", say: "Talk about how you train new Fahrer" },
      { line: "L9", quote: "Ladungssicherung", say: "Say Ladungssicherung" },
    ]);
    expect(out.items[0].outline.map((o) => o.id)).toEqual(["L9"]);
    expect(out.rejected).toBe(1);
  });
  it("D4: at most four points, as before", () => {
    const five = ["L5", "L6", "L8", "L9", "L13"].map((id) => ({ line: id, quote: line(id).replace(/^- /, "").split(" ").slice(0, 3).join(" "), say: "Describe the team" }));
    expect(ask(five).items[0].outline).toHaveLength(4);
  });
});
