import type { MatchAnswer } from "@/lib/v2/schemas";

// CR-67 B1: the invented material of the example row on "/" ("Proof, not a score"). It describes no real person, employer or ad. `answer` has the shape of the AI's matching answer; code checks it as it
// checks a real one (lib/v2/live/example.ts), and the page shows only what that check lets through. A visitor reads the two lines; the owner approved them on 2026-12-09 (docs/v2/DRAFT-SENTENCES.md, L20).
export type Example = {
  requirement: { id: string; group: "must"; type: "tool"; quote: string; summary: string };
  lines: { id: string; text: string; from: number[] }[];
  answer: MatchAnswer;
};

export const EXAMPLE: Example = {
  requirement: { id: "R1", group: "must", type: "tool", quote: "Weekly reporting in SQL", summary: "SQL reporting" },
  lines: [
    { id: "L1", text: "2022-2025 Data assistant at a made-up bakery chain", from: [1] },
    { id: "L2", text: "Wrote the weekly sales report for three shops in SQL", from: [2] },
  ],
  answer: { results: [{ requirement: "R1", status: "met", lines: ["L2"], quote: "weekly sales report", reason: "" }] },
};
