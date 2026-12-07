import { CAUSES49, causeOf49, type Cause49, type Detail } from "./match1Errors";
import type { Status } from "./verdict";

// CR-51 part B: counts for docs/v2/MATCH-2-ANALYSIS.md. Pure code over rows (pair, requirement id, type, statuses, line ids): no AI, no network, and no word from an ad or a CV.

const hasEvidence = (s: Status | "none") => s === "met" || s === "partly";

// "Has evidence or none agrees" (the bar) fails: one side says met or partly, the other does not. A requirement the model's reading did not line up with is not compared.
export const isEvidenceMiss = (r: Detail): boolean => r.ai !== "none" && hasEvidence(r.ai) !== hasEvidence(r.key);
export const evidenceMisses = (rows: Detail[]): Detail[] => rows.filter(isEvidenceMiss);
export function evidenceAgreement(rows: Detail[]): { compared: number; agree: number } {
  const compared = rows.filter((r) => r.ai !== "none");
  return { compared: compared.length, agree: compared.filter((r) => !isEvidenceMiss(r)).length };
}

export function causesByPair(rows: Detail[]): Record<string, Partial<Record<Cause49, number>>> {
  const out: Record<string, Partial<Record<Cause49, number>>> = {};
  for (const r of rows) {
    const c = causeOf49(r);
    if (c === null) continue;
    out[r.pair] ??= {};
    out[r.pair][c] = (out[r.pair][c] ?? 0) + 1;
  }
  return out;
}

export function countCauses(rows: Detail[]): Partial<Record<Cause49, number>> {
  const out: Partial<Record<Cause49, number>> = {};
  for (const r of rows) {
    const c = causeOf49(r);
    if (c !== null) out[c] = (out[c] ?? 0) + 1;
  }
  return out;
}

const CAUSE_ORDER = Object.keys(CAUSES49) as Cause49[];
const SHORT: Record<string, string> = { met: "met", partly: "partly", missing: "missing", cant_tell: "can't tell", unconfirmed: "refused by the check", none: "no fitting requirement" };
const pct = (n: number, d: number) => (d === 0 ? "n/a" : `${((100 * n) / d).toFixed(1)}%`);
const num = (id: string) => Number(id.replace(/\D/g, ""));

// key → model pairs of a set of rows, most common first
export function keyToModel(rows: Detail[]): string {
  const by = new Map<string, number>();
  for (const r of rows) by.set(`${SHORT[r.key] ?? r.key} → ${SHORT[r.ai]}`, (by.get(`${SHORT[r.key] ?? r.key} → ${SHORT[r.ai]}`) ?? 0) + 1);
  return [...by.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k, n]) => `${k}: ${n}`).join("; ") || "none";
}

// the cause columns of a table, for a list of rows grouped by pair
export function causePairTable(rows: Detail[]): string[] {
  const by = causesByPair(rows);
  const pairs = [...new Set(rows.map((r) => r.pair))].sort((a, b) => num(a) - num(b));
  const used = CAUSE_ORDER.filter((c) => rows.some((r) => causeOf49(r) === c));
  const out = [`| Pair | ${used.map((c) => CAUSES49[c]).join(" | ")} | all |`, `|---|${used.map(() => "---").join("|")}|---|`];
  for (const p of pairs) {
    const c = by[p] ?? {};
    out.push(`| ${p} | ${used.map((u) => c[u] ?? 0).join(" | ")} | ${Object.values(c).reduce((a, b) => a + b, 0)} |`);
  }
  const all = countCauses(rows);
  out.push(`| all | ${used.map((u) => all[u] ?? 0).join(" | ")} | ${Object.values(all).reduce((a, b) => a + b, 0)} |`);
  return out;
}

export { pct };
