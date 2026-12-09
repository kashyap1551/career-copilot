import { appendFileSync, readFileSync } from "node:fs";

// CR-76: one line per check of `npm run smoke:live`, written while the tests run and read at the end for the verdict (smoke/verdict.ts). Adapted from Pipefinch's PF-64.
// "block": if it fails, the site must not ship. "fix": if it fails, it can ship, and this is to be fixed.

export type Severity = "block" | "fix";
export type Finding = { project: string; check: string; severity: Severity; ok: boolean; evidence: string };

export const FINDINGS = "test-results/live/findings.jsonl";

export const record = (finding: Finding) => appendFileSync(FINDINGS, JSON.stringify(finding) + "\n");

export const readFindings = (): Finding[] =>
  readFileSync(FINDINGS, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Finding);

/** DO NOT SHIP if a "block" check failed; SHIP WITH FIXES if only "fix" checks failed; otherwise SHIP. */
export function verdictOf(findings: Finding[]): { verdict: "SHIP" | "SHIP WITH FIXES" | "DO NOT SHIP"; reason: string } {
  const failed = findings.filter((f) => !f.ok);
  const blocked = failed.filter((f) => f.severity === "block");
  const fixes = failed.filter((f) => f.severity === "fix");
  const names = (list: Finding[]) => [...new Set(list.map((f) => `${f.check} (${f.project})`))].join("; ");
  if (findings.length === 0) return { verdict: "DO NOT SHIP", reason: "no check ran, so nothing is proven" };
  if (blocked.length) return { verdict: "DO NOT SHIP", reason: `a check that must pass failed: ${names(blocked)}` };
  if (fixes.length) return { verdict: "SHIP WITH FIXES", reason: `every check that must pass passed; to fix: ${names(fixes)}` };
  return { verdict: "SHIP", reason: `all ${findings.length} checks passed, at both sizes` };
}
