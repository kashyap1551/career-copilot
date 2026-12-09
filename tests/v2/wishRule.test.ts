import { describe, expect, it } from "vitest";
import { groupByWish } from "@/lib/v2/wishRule";
import { runLiveCheck } from "@/lib/v2/live/pipeline";
import { AD_READ, CV_LINES, standIn } from "../v2live/standIns";

// CR-70 B3: a requirement whose own line says it is a wish is not a must-have: code lists it with the nice-to-haves. Every ad here is INVENTED. Written BEFORE the rule; every expected value is by hand.

const AD = [
  "Shift lead at Beispiel Café, Leipzig.",
  "We are particularly interested in applicants who have run a morning shift on their own.",
  "- You must have a food hygiene certificate.",
  "- At least two years behind an espresso machine.",
  "- Latte art is a plus.",
  "- German at B2 is required.",
  "- Nice to have: knowledge of till software.",
  "- Careful stock keeping, ideally in a spreadsheet.",
  "- Ideally you speak some Polish.",
  "- A first aid course (preferred).",
  "- Bonus: you have trained new staff.",
  "- Barista competitions are a bonus.",
  "- Experience with roasting is preferred but not required.",
  "- Cash handling; wine service is a plus.",
  "- Opening the shop, closing it, preferably both.",
  "- Experience with milk alternatives, cold brew or filter coffee is a plus.",
  "- Strong teamwork, latte art a plus.",
  "- At least one season in a busy café is preferred.",
  "- Experience planning bonus schemes.",
  "- Managing our preferred suppliers.",
  "- Kenntnisse in Warenwirtschaft sind von Vorteil.",
  "- Idealerweise hast du schon Kaffee geröstet.",
].join("\n");

const group = (quote: string, was: "must" | "nice" | "task" = "must") => groupByWish(was, quote, AD);

describe("CR-70 B3: the line says it is a wish", () => {
  it("W1: 'particularly interested in applicants who …', quoted whole or in part", () => {
    expect(group("We are particularly interested in applicants who have run a morning shift on their own.")).toBe("nice");
    expect(group("run a morning shift on their own")).toBe("nice");
  });
  it("W2: is a plus, nice to have, ideally, preferred, bonus", () => {
    for (const quote of [
      "Latte art is a plus",
      "knowledge of till software",
      "Ideally you speak some Polish",
      "speak some Polish",
      "A first aid course",
      "you have trained new staff",
      "Barista competitions are a bonus",
      "Experience with roasting",
      "wine service",
      "Experience with milk alternatives, cold brew or filter coffee is a plus",
    ])
      expect(group(quote), quote).toBe("nice");
  });
  it("W3: German", () => {
    expect(group("Kenntnisse in Warenwirtschaft")).toBe("nice");
    expect(group("schon Kaffee geröstet")).toBe("nice");
  });
});

describe("CR-70 B3: a real must-have is unchanged", () => {
  it("W4: must, required, at least", () => {
    for (const quote of ["a food hygiene certificate", "At least two years behind an espresso machine", "German at B2"]) expect(group(quote), quote).toBe("must");
  });
  it("W5: 'at least' wins over a wish word on the same line", () => {
    expect(group("At least one season in a busy café")).toBe("must");
  });
  it("W6: the wish is only about a detail of the line, or about the other half of it", () => {
    for (const quote of ["Careful stock keeping", "Careful stock keeping, ideally in a spreadsheet", "Cash handling", "Opening the shop", "Strong teamwork"]) expect(group(quote), quote).toBe("must");
    expect(group("ideally in a spreadsheet")).toBe("nice");
  });
  it("W7: 'bonus' and 'preferred' as part of the work itself are not a wish", () => {
    expect(group("Experience planning bonus schemes")).toBe("must");
    expect(group("Managing our preferred suppliers")).toBe("must");
  });
  it("W8: a quote that is also on a line with no wish stays; so does one that is on no line", () => {
    expect(groupByWish("must", "wine service", "Wine service every evening.\nWine service is a plus.")).toBe("must");
    expect(groupByWish("must", "forklift", AD)).toBe("must");
  });
  it("W9: a nice-to-have and a task are never moved", () => {
    expect(group("Latte art is a plus", "nice")).toBe("nice");
    expect(group("Latte art is a plus", "task")).toBe("task");
  });
  it("W10: a stop inside 'e.g.' does not cut the line", () => {
    expect(groupByWish("must", "Experience with a booking tool", "Experience with a booking tool (e.g. a calendar) is a plus.")).toBe("nice");
  });
});

// By hand, on the invented ad below: R1 stays a must-have and is met. R2 is a wish, so it is listed as a nice-to-have: the missing permit no longer blocks and is not counted.
describe("CR-70 B3: in the check", () => {
  const adText = "Analyst. You must know Excel and SQL. We are particularly interested in applicants who hold a work permit for Examplestan.";
  const permit = { kinds: ["permit"], mode: null, places: [], hoursMin: null, hoursMax: null, durationWeeks: null, start: null, contract: null, permitCountry: "XX", otherKind: null };
  const run = () =>
    runLiveCheck(
      { lines: CV_LINES, adText },
      {
        generate: standIn({
          script: {
            ad: {
              ...AD_READ,
              requirements: [
                { group: "must", type: "tool", quote: "Excel and SQL", summary: "Excel and SQL", logistics: null },
                { group: "must", type: "logistics", quote: "applicants who hold a work permit for Examplestan", summary: "Work permit", logistics: permit },
              ],
            },
            match: { results: [{ requirement: "R1", status: "met", lines: ["L3"], quote: "Excel and SQL", reason: "Used for reports." }] },
          },
        }).generate,
        modelId: "m",
      },
    );

  it("W11: the row is a nice-to-have and is not counted as a must-have", async () => {
    const { report } = await run();
    expect(report.rows.map((r) => r.group)).toEqual(["must", "nice"]);
    expect(report.verdict).toMatchObject({ mustTotal: 1, mustMet: 1, blocker: false });
  });
  it("W12: what the AI is asked does not change: the matching still shows both as must-haves", async () => {
    const { generate, calls } = standIn({
      script: { ad: { ...AD_READ, requirements: [{ group: "must", type: "tool", quote: "Excel and SQL", summary: "x", logistics: null }, { group: "must", type: "tool", quote: "a work permit for Examplestan", summary: "y", logistics: null }] } },
    });
    await runLiveCheck({ lines: CV_LINES, adText }, { generate, modelId: "m" });
    const asked = calls.find((c) => c.kind === "match")!.prompt;
    expect(asked).toContain("R2: [must, tool] a work permit for Examplestan");
  });
});
