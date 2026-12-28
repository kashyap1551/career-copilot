// CR-132 (part 5, finding F41): the one thing to do today, chosen by plain code from the statuses the check already gave. No AI, no network. The words are in nextStepWording.ts.

import type { LiveRow } from "./pipeline";
import { YEARS } from "./rowNote";

export type StepKind = "apply" | "ask" | "sharpen" | "state" | "missing" | "none";
export type NextStep = { kind: StepKind; row: LiveRow | null; more?: LiveRow[] }; // CR-148: the other missing things of the same kind, named beside the first

// what an evening with the CV cannot change: a language, the conditions of place and hours, and a number of years (CR-135)
const fixed = (r: LiveRow) => r.type === "language" || r.type === "logistics" || (r.type === "experience" && YEARS.test(r.quote));

export function nextStep(rows: LiveRow[]): NextStep | null {
  const musts = rows.filter((r) => r.group === "must" && r.type !== "quality" && r.rule !== "condition");
  if (musts.length === 0) return null;
  const shown = musts.filter((r) => r.status === "met" || r.status === "partly");
  const missing = musts.filter((r) => r.status === "missing");
  const unjudged = musts.filter((r) => r.status === "cant_tell" || r.status === "unconfirmed");
  const at = (kind: StepKind, row: LiveRow | undefined): NextStep | null => (row ? { kind, row } : null);
  if (shown.length === 0 && missing.length > 0 && unjudged.length === 0) return { kind: "none", row: null };
  // CR-150: a training or degree that is missing is not made in an evening either; one that is met only in part can still be said more clearly
  const [first, ...more] = missing.filter((r) => fixed(r) || r.type === "education");
  if (first) return { kind: "ask", row: first, ...(more.length > 0 ? { more } : {}) };
  return (
    at("sharpen", musts.find((r) => r.status === "partly" && !fixed(r))) ??
    at("state", unjudged[0]) ??
    at("missing", missing[0]) ??
    at("ask", musts.find((r) => r.status === "partly")) ?? { kind: "apply", row: null }
  );
}
