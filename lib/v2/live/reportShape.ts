// CR-132 (finding F58): the server's answer is used only when it is a whole report. Half of one took the page down, and what was pasted with it. Pure.
import type { LiveReport } from "./pipeline";

const object = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const COUNTS = ["judged", "mustTotal", "mustJudged", "mustMet", "mustPartly", "points", "qualities"] as const;

export function isReport(value: unknown): value is LiveReport {
  if (!object(value) || !object(value.verdict) || !Array.isArray(value.rows)) return false;
  const verdict = value.verdict;
  if (typeof verdict.level !== "string" || !COUNTS.every((k) => typeof verdict[k] === "number")) return false;
  return value.rows.every((row) => object(row) && typeof row.id === "string" && typeof row.quote === "string" && typeof row.status === "string" && Array.isArray(row.lines) && Array.isArray(row.hints));
}
