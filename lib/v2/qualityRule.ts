// CR-53 part C (the reviewer's rule, docs/DECISIONS.md CR-53): a requirement of type "quality" (a trait, an attitude, a promise) is always "can't tell", set by plain code, whatever the model says.
// A CV cannot show a quality, and two reviewers cannot agree on one from a line. What the model cited stays as HINTS: lines that may bear on the quality, shown apart, never evidence and never scored.
// Qualities never count in the verdict (lib/v2/verdict.ts, CR-45), so this changes no verdict. Pure: no AI, no network. The step is in lib/v2/cantTellRule.ts (option `qualities`, off unless given).

// DRAFT wording (docs/v2/DRAFT-SENTENCES.md): shown to no person yet, only the scripts use it; a new or changed sentence is DRAFT until the owner approves it.
export const QUALITY_REASON = "A CV cannot show a quality.";

// The hints: the lines the model cited that exist in the CV, each once, in the model's order.
export function qualityHints(cited: string[], known: ReadonlySet<string>): string[] {
  return [...new Set(cited)].filter((l) => known.has(l));
}
