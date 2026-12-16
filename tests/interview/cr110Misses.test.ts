import { describe, expect, it } from "vitest";
import { checkInterview } from "@/lib/v2/interview/check";
import { hintOf } from "@/lib/v2/interview/hint";
import { planSlots, type PrepTarget } from "@/lib/v2/interview/plan";

// CR-116: why the CR-110 run (the saved answers of local-data/cr110, no new call) showed questions without a CV line, and 7 questions for N1 and N2. Each case below is a line of the run, by pair and line id; the
// CV lines and the AI's words are those of the saved raw answers (invented pairs, fixtures/interview-pairs/pairs.ts). Written BEFORE the code changed. The findings, by hand from the saved answers:
//   N2 Q7 (the English question): the AI GAVE its line (L17); CODE dropped the QUESTION: the check "no name that is not in the role, the requirement or the CV" met "English", and the German CV says "Englisch".
//     That is a false drop on German text: FIXED below (a language's English name is known when its German name is).
//   N2 Q1 (L13), Q2 (L5, L6), Q4 (L6, L8), Q5 (L6), Q8 (L9) and N3 Q5 (L19): the AI GAVE the lines and each quote is in its line; CODE dropped the HINTS: they are English words about a German line ("training", "role",
//     "daily tours", "keep", "train") that the line does not hold, and a reflection with "you" before "you would". That is the rule of CR-91 doing what it says, not a mistake of reading; whether a hint may translate is a
//     decision for the reviewer (docs/rounds/CR-116.md). These cases pin today's behaviour so that a change is deliberate.
//   N1 Q4: the AI gave lines; CODE dropped the QUESTION: a question about a gap may not assume the work exists, and "which of your work" does (the rule of CR-90). Also by design.

const target = (quote: string, summary: string, status: PrepTarget["status"] = "missing"): PrepTarget => ({ id: "R7", group: "must", status, quote, summary });
const ask = (t: PrepTarget, lines: { id: string; text: string }[], title: string, question: string, line: string, quote: string, say: string) =>
  checkInterview({ items: [{ slot: "Q1", question, outline: [{ line, quote, say }] }] }, planSlots([t]), lines, title);

const N2_L17 = "Deutsch (Muttersprache), Englisch (B1)";
const N2_Q7 = "Have you used English at work, and how would you bring your English up to B2?";

describe("CR-116: a German CV's language names are known in English (N2 Q7, fixed)", () => {
  const t = target("Englischkenntnisse mindestens B2", "Englisch mindestens B2");
  const lines = [{ id: "L17", text: N2_L17 }];
  it("L1: the question of N2 Q7 is shown, with its line", () => {
    const out = ask(t, lines, "Disponent (m/w/d) Stückgut", N2_Q7, "L17", "Englisch (B1)", "Say Englisch (B1)");
    expect(out.items.map((i) => i.question)).toEqual([N2_Q7]);
    expect(out.items[0].outline.map((o) => [o.id, o.say])).toEqual([["L17", "Mention the line: Englisch (B1)"]]);
    expect(out.dropped).toBe(7); // the other seven slots have no answer in this small case
  });
  it("L2: a language the CV does not name is still not known: a question naming French is dropped", () => {
    const out = ask(t, lines, "Disponent (m/w/d) Stückgut", "Have you used French at work, and how would you bring your French up to B2?", "L17", "Englisch (B1)", "Say Englisch (B1)");
    expect(out.items).toEqual([]);
  });
  it("L3: nor is a German word for a language, when its English name stands in an English CV: only the German CV opens the English name", () => {
    const english = [{ id: "L17", text: "German (native), English (B1)" }];
    const out = ask(target("English at least B2", "English at least B2"), english, "Dispatcher", "Have you used French at work, and how would you bring your English up to B2?", "L17", "English (B1)", "Say English (B1)");
    expect(out.items).toEqual([]);
  });
});

describe("CR-116: dropped by design, written up for the reviewer (pinned as they are today)", () => {
  const req = "Sie planen die tägliche Tour für unsere Fahrzeuge tägliche Touren für Fahrzeuge planen";
  it.each([
    ["N2 Q1 L13", "Describe the training as Kaufmann für Spedition und Logistikdienstleistung, Handelskammer Hannover, 2012 - 2015", "Kaufmann für Spedition und Logistikdienstleistung, Handelskammer Hannover, 2012 - 2015"],
    ["N2 Q2 L5", "Describe the role as Disponent at Nordwerk Spedition GmbH, 04/2019 - heute", "Disponent, Nordwerk Spedition GmbH, 04/2019 - heute"],
    ["N2 Q2 L6", "Talk about how you plan the daily tours for 22 Lkw in the region Hannover", "- Plane täglich die Touren für 22 Lkw in der Region Hannover und halte die Lieferzeiten ein"],
    ["N2 Q4 L8", "Talk about how you rebuilt the Tourenliste in Excel to count the Leerfahrten", "- Habe die Tourenliste in Excel so umgebaut, dass sie die Leerfahrten zählt; die Leerfahrten sanken um ein Fünftel"],
    ["N2 Q5 L6", "Talk about how you keep the Lieferzeiten in the region Hannover", "- Plane täglich die Touren für 22 Lkw in der Region Hannover und halte die Lieferzeiten ein"],
    ["N2 Q8 L9", "Talk about how you train new Fahrer in der Ladungssicherung", "- Schule neue Fahrer in der Ladungssicherung"],
    ["N3 Q5 L19", "If asked how much SQL you know, say how you would learn more SQL.", "Python, pandas, matplotlib, SQL, Excel"],
  ])("H%#: %s: the hint is dropped by the claim rule (words that are not on the line, or a 'you' before 'you would')", (_, say, line) => {
    expect(hintOf(say, line, req)).toBeNull();
  });
  it("H7: the same line with a hint made of its own words is kept (the rule is not the line's fault)", () => {
    expect(hintOf("Say Kaufmann für Spedition und Logistikdienstleistung", "Kaufmann für Spedition und Logistikdienstleistung, Handelskammer Hannover, 2012 - 2015", req)).toBe(
      "Mention the line: Kaufmann für Spedition und Logistikdienstleistung",
    );
  });
  it("H8: N1 Q4: a gap question that says 'which of your work' is dropped, the rule of CR-90", () => {
    const t = target("At least 2 years of experience designing online courses for adults", "2+ years designing online courses for adults", "partly");
    const lines = [{ id: "L11", text: "- Designed an onboarding course for new volunteers of a food bank in Articulate Storyline, and tested it with six volunteers" }];
    const out = ask(t, lines, "Learning Experience Designer", "Have you designed online courses for adults, and which of your work would you point to?", "L11", "onboarding course for new volunteers", "Describe the onboarding course for new volunteers of a food bank in Articulate Storyline");
    expect(out.items).toEqual([]);
  });
});
