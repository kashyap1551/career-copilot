import { buildV2Cv } from "../lib/v2/cvProfile";
import { cvLogicalLines } from "../lib/v2/cvLines";
import type { CvRead } from "../lib/v2/schemas";

// CR-45 part 4: the invented CV of the /v2 browser test ("Sam Example") and the reading a stand-in model gives for it. No real CV, no AI. The longest line is the
// Technical line (91 characters), so no shorter line counts as "full width" and nothing is joined by width. The logical lines are the 16 lines as written.
export const V2_CV = [
  "Sam Example",
  "Junior product analyst, Hamburg, Germany",
  "Experience",
  "Working Student, Example Shop, Hamburg, 2022 - 2024",
  "Pick and pack customer orders in a hub.",
  "Projects",
  "Order Tracker: a Tableau dashboard with a CSV export for the team",
  "Education",
  "B.Sc. Business Administration, University of Example, 2018 - 2021",
  "M.A. Marketing, University of Example, expected 2027",
  "Skills",
  "Technical: JavaScript, TypeScript, SQL, Git and GitHub, React, Node, Vitest and Playwright.",
  "Business: competitor analysis, pricing research, HubSpot.",
  "Languages: English (fluent), German (B1), Hindi",
  "Writing",
  "Blog on Medium about product thinking",
].join("\n");

export const V2_LOGICAL = cvLogicalLines(V2_CV).lines.map((l) => l.text);

const skill = (name: string, group: "tool" | "method" | "domain", lines: string[]) => ({ name, group, lines });
export const V2_READ: CvRead = {
  location: { text: "Hamburg, Germany", lines: ["L2"] },
  languages: [
    { language: "English", level: "fluent", lines: ["L14"] },
    { language: "German", level: "B1", lines: ["L14"] },
    { language: "Hindi", level: null, lines: ["L14"] },
  ],
  education: [
    { what: "B.Sc. Business Administration", lines: ["L9"] },
    { what: "M.A. Marketing", lines: ["L10"] },
  ],
  experience: [{ role: "Working Student", organisation: "Example Shop", dates: "2022 - 2024", lines: ["L4", "L5"] }],
  projects: [{ name: "Order Tracker", lines: ["L7"] }],
  skills: [
    skill("JavaScript", "tool", ["L12"]), skill("TypeScript", "tool", ["L12"]), skill("SQL", "tool", ["L12"]), skill("Git", "tool", ["L12"]), skill("GitHub", "tool", ["L12"]),
    skill("React", "tool", ["L12"]), skill("HubSpot", "tool", ["L13"]), skill("competitor analysis", "method", ["L13"]), skill("pricing research", "method", ["L13"]),
    skill("Pick and pack", "method", ["L5"]), skill("Medium", "tool", ["L16"]), skill("CSV export", "tool", ["L7"]),
    skill("Docker", "tool", ["L99"]), skill("Tableau", "tool", ["L12"]), skill("Excel", "tool", []),
  ],
};
export const V2_ANSWER = { cv: buildV2Cv(V2_READ, V2_LOGICAL.map((text, i) => ({ id: `L${i + 1}`, text, from: [i + 1] })), new Date("2026-12-06T00:00:00Z")) };
