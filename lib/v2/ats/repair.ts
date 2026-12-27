// CR-133: what to repair first, and what changed between two checks of a CV file. Plain code over the seven checks: nothing is judged anew.

import type { AtsReport, Check, CheckId, Status } from "./types";

// the order of importance: without text nothing is read; then what mixes or loses the person's own facts; then how the page is read
const BY_IMPORTANCE: CheckId[] = ["text", "order", "contact", "name", "headings", "fonts", "links"];
const RANK: Record<Status, number> = { skipped: 0, pass: 1, look: 2, problem: 3 };

const inOrder = (report: AtsReport): Check[] => BY_IMPORTANCE.flatMap((id) => report.checks.filter((c) => c.id === id));

export const repairFirst = (report: AtsReport): Check | null => inOrder(report).find((c) => c.status === "problem") ?? inOrder(report).find((c) => c.status === "look") ?? null;

// the ids are in the order the page lists the checks. A check that could not run, before or after, is neither better nor worse.
export function compareReports(before: AtsReport, after: AtsReport): { better: CheckId[]; worse: CheckId[]; left: CheckId[] } {
  const was = new Map(before.checks.map((c) => [c.id, c.status]));
  const changed = (test: (old: number, now: number) => boolean) =>
    after.checks
      .filter((c) => {
        const old = was.get(c.id);
        return old !== undefined && old !== "skipped" && c.status !== "skipped" && test(RANK[old], RANK[c.status]);
      })
      .map((c) => c.id);
  return {
    better: changed((old, now) => now < old),
    worse: changed((old, now) => now > old),
    left: after.checks.filter((c) => c.status === "problem" || c.status === "look").map((c) => c.id),
  };
}
