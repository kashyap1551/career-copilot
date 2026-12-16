import { describe, expect, it } from "vitest";
import { hintOf } from "@/lib/v2/interview/hint";
import { checkInterview } from "@/lib/v2/interview/check";
import { INTERVIEW_INSTRUCTIONS, planSlots, type PrepTarget } from "@/lib/v2/interview/plan";

// CR-91: a hint may only ask to describe what its CV line says. The bad hints are the reviewer's 8 cases of CR-90 (by pair and question); the CV lines and requirements beside them are INVENTED here, not the
// fixtures'. In each case the invented requirement is made to say the claimed words too, which is the hardest case for the check: the ad's words must not carry a claim onto a line that does not say it.
// Expected results are worked out by hand: a flagged point is dropped whole (its CV line too) and counted.
// CR-117 (the reviewer's decision, 16 Dec 2026): a flagged HINT is left out and its CV line stays, with no hint (say: null), and nothing is counted as rejected. `dropped` below is that result: the hint is not shown.

const run = (line: string, requirement: string, say: string) => {
  const target: PrepTarget = { id: "R1", group: "must", status: "met", quote: requirement, summary: requirement };
  const out = checkInterview({ items: [{ slot: "Q1", question: "How would you describe this work?", outline: [{ line: "L1", quote: line, say }] }] }, planSlots([target]), [{ id: "L1", text: line }], "Analyst");
  return { points: out.items[0].outline.map((l) => l.say), rejected: out.rejected };
};
const dropped = { points: [null], rejected: 0 }; // CR-117: was { points: [], rejected: 1 }

describe("CR-91: the reviewer's 8 cases are dropped", () => {
  it.each([
    ["S02 Q4", "Built dashboards for three departments", "Gathering needs from different teams", "Show experience gathering needs from different teams"],
    ["S06 Q3, teams", "Built a booking app in a university course", "Gathering requirements from different teams", "Say that requirements were gathered from different teams"],
    ["S06 Q3, solo", "Built a booking app in a university course", "Able to work solo on a project", "Acknowledge it was a solo project"],
    ["S06 Q4", "Developed a web shop in a course project", "Design choices, coding and user feedback", "Walk through the project, covering design choices, coding and user feedback"],
    ["S06 Q6", "Queried sales data with SQL and built dashboards", "Turn queried data into dashboards", "Say that queried data was turned into dashboards"],
    ["S08 Q3", "Answered tickets at the support desk", "Contact with users and their needs", "Say that the support desk gave contact with users' needs"],
    ["S08 Q5", "Built a to-do app as a student project", "Care about who the users are", "Explain who the users were"],
    ["S08 Q7", "Built REST endpoints for a course project", "Split a larger feature into separate endpoints", "Explain that a larger feature was split into separate endpoints"],
    ["S08 Q8, order", "Fixed bugs as a software intern", "Choose the order of bugs", "Say how the order of bugs was chosen"],
    ["S08 Q8, time", "Fixed bugs as a software intern", "Make choices with limited time", "Explain how limited time as an intern forced choices"],
  ])("%s", (_, line, requirement, say) => {
    expect(run(line, requirement, say)).toEqual(dropped);
  });
  it("S02 Q3: a point with an empty hint is not shown", () => {
    expect(run("Built dashboards", "Dashboards", "")).toEqual(dropped);
    expect(run("Built dashboards", "Dashboards", "  . ")).toEqual(dropped);
  });
});

describe("CR-91: people, teams, users, feedback, requirements, choices and solo", () => {
  const LINE = "Built monthly reports";
  it.each(["people", "team", "users", "feedback", "requirements", "choices", "solo", "alone", "stakeholders", "colleagues", "customers", "decisions"])("W1: a hint may not name %s when neither the line nor the requirement does", (word) => {
    expect(run(LINE, "Monthly reports", `Describe the reports and the ${word}`)).toEqual(dropped);
  });
  it("W2: it may when the line says it, or the requirement does", () => {
    expect(run("Built monthly reports for the sales team", "Reports", "Describe the reports for the sales team").points).toEqual(["Describe the reports for the sales team"]);
    expect(run(LINE, "Work in a team", "Describe the reports and the team").points).toEqual(["Describe the reports and the team"]);
  });
  it("W3: an ordinary word of the requirement is not enough: it must be in the line", () => {
    expect(run(LINE, "Automated reporting", "Describe the automated reports")).toEqual(dropped);
  });
});

describe("CR-91: what an honest hint looks like", () => {
  it.each([
    ["Wrote SQL queries to reconcile order data", "Describe the SQL queries written to reconcile order data"],
    ["Built monthly dashboards in Tableau", "Say what the monthly Tableau dashboards were"],
    ["Ran the weekly review meeting with warehouse leads", "Describe running the weekly review meeting with warehouse leads"],
    ["Kept the capacity forecast in Excel", "Explain the capacity forecasts kept in Excel"],
  ])("H1: from %j, %j is kept", (line, say) => {
    expect(run(line, "Data work", say)).toEqual({ points: [say], rejected: 0 });
  });
});

describe("CR-91: beyond the line, only as a reflection", () => {
  const LINE = "Fixed bugs as a software intern";
  it.each([
    "If asked how the order was decided, say how you would decide",
    "If asked about user feedback, say how you would collect it",
    "If asked who the users were, say how you would find out",
  ])("F1: %j is kept", (say) => {
    expect(run(LINE, "Fix bugs", say)).toEqual({ points: [say], rejected: 0 });
  });
  it.each([
    "If asked about the team you led, say how you would lead one",
    "If asked how the order was decided, say how you decided",
    "If asked how the order was decided, say how you would decide again",
    "If asked how the order was decided, say you would explain that users asked for it",
    "If asked about Kubernetes, say how you would learn it",
    "If asked about the order, explain the choices",
    "Say how you would decide the order",
  ])("F2: %j is dropped", (say) => {
    expect(run(LINE, "Fix bugs", say)).toEqual(dropped);
  });
  it("F3: a reflection may name what the requirement names", () => {
    const say = "If asked about Power BI, say how you would learn it";
    expect(run("Built dashboards in Tableau", "Reports in Power BI", say)).toEqual({ points: [say], rejected: 0 });
  });
});

describe("CR-91: the instruction", () => {
  it("N1: says the rule, shows the reflection and the 8 cases as what not to write", () => {
    for (const words of [
      "If asked how the order was decided, say how you would decide",
      "Show experience gathering needs from different teams",
      "requirements were gathered from different teams",
      "acknowledge it was a solo project",
      "covering design choices, coding and user feedback",
      "queried data was turned into dashboards",
      "gave contact with users' needs",
      "Explain who the users were",
      "a larger feature was split into separate endpoints",
      "how the order of bugs was chosen",
      "how limited time as an intern forced choices",
    ])
      expect(INTERVIEW_INSTRUCTIONS).toContain(words);
  });
});

describe("CR-91: what the CV line itself may not lend to a hint", () => {
  it("W4: first person and 'you' are not repeated, even from a line that says them", () => {
    expect(hintOf("Describe my dashboards", "Built my dashboards", "")).toBeNull();
    expect(hintOf("Describe your order report", "Wrote the Know Your Order report", "")).toBeNull();
    expect(hintOf("Describe the order report", "Wrote the Know Your Order report", "")).toBe("Describe the order report");
  });
  it("W5: an empty hint is no hint", () => {
    expect(hintOf("", "Built dashboards", "")).toBeNull();
    expect(hintOf("  . ", "Built dashboards", "")).toBeNull();
  });
  it("H2: a word matches its -ing and -ed forms when the line's word ends in e", () => {
    expect(hintOf("Describe reconciling the order files", "Reconciled order files; reconcile rules", "")).toBe("Describe reconciling the order files");
    expect(hintOf("Describe reconciling the order files", "Wrote rules that reconcile order files", "")).toBe("Describe reconciling the order files");
  });
});
