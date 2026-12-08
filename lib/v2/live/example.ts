import { EXAMPLE, type Example } from "@/fixtures/example-row";
import { checkMatchWithRule } from "../cantTellRule";
import type { LiveRow } from "./pipeline";

// CR-67 B1: the example row of "Proof, not a score" on "/". Built by code from the invented fixture: the fixture's answer goes through the same check as a real answer (lib/v2/cantTellRule.ts, with its
// proof gate), so the page cannot show a "met" its CV line does not hold. No AI, no network. No reason is shown: nobody wrote one.
export function exampleRow(example: Example = EXAMPLE): LiveRow {
  const { requirement, lines, answer } = example;
  const [checked] = checkMatchWithRule(answer, [requirement], lines);
  return {
    ...requirement,
    status: checked.status,
    reason: "",
    reasonBy: null,
    rule: checked.rule,
    lines: checked.status === "unconfirmed" ? [] : lines.filter((l) => checked.lines.includes(l.id)).map(({ id, text }) => ({ id, text })),
    hints: [],
  };
}
