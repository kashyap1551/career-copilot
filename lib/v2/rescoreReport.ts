// CR-47 part B: a results file gets a section "Rescored with the CR-47 rule (no new call)" AFTER its original text. The original text is never changed: a section from an
// earlier rescoring (it is always the last one) is replaced; nothing before it is touched. Pure.

export const RESCORED_HEADING = "## Rescored with the CR-47 rule (no new call)";

export function withRescoredSection(original: string, section: string): string {
  const at = original.indexOf(`\n${RESCORED_HEADING}`);
  const kept = (at >= 0 ? original.slice(0, at) : original).replace(/\n*$/, "");
  return `${kept}\n\n${section.replace(/\n*$/, "")}\n`;
}
