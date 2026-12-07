import type { Rule } from "./cantTellRule";
import { confusion, type MatchRow } from "./matchErrors";
import { table } from "./matchErrorsReport";
import { REQ_TYPES } from "./schemas";
import type { ReqType } from "./verdict";

// CR-49 part C: the disagreements of the fresh MATCH-1 run (Qwen), each with one cause, for the section "MATCH-1, Qwen, fresh" of docs/v2/MATCH-ERRORS.md. Pure code over rows: a row
// names a pair and a requirement id, its type and group, the two statuses and the line ids. No requirement text and no CV text is ever passed in, so what is written can be committed.

export type Detail = MatchRow & {
  rule: Rule; // what the CR-47 can't-tell rule did to the model's answer (lib/v2/cantTellRule.ts)
  keyLines: string[]; // the CV line ids the key names for this requirement
  modelLines: string[]; // the CV line ids the model cited (after the check)
  modelType?: ReqType | null; // the type the model's own reading gave the requirement (the rule looks at that one, not the key's); null when none lined up
};

export type Cause49 = "met-vs-partly" | "partly-vs-missing" | "cant-tell-cited" | "bad-citation" | "key?" | "other";

export const CAUSES49: Record<Cause49, string> = {
  "met-vs-partly": "met against partly",
  "partly-vs-missing": "partly against missing",
  "cant-tell-cited": "can't tell that cites lines (kept by the rule)",
  "bad-citation": "the cited line does not hold the evidence",
  "key?": "key? the model found evidence on a line the key did not name",
  other: "other",
};

const isEvidence = (s: string) => s === "met" || s === "partly";
const ROW: Record<string, string> = { met: "met", partly: "partly", missing: "missing", cant_tell: "can't tell", unconfirmed: "refused by the check", none: "no fitting requirement" };

// First that fits. null: the two agree, or the AI's reading did not line up with this key requirement (it is not compared).
export function causeOf49(r: Detail): Cause49 | null {
  if (r.ai === "none" || r.ai === r.key) return null;
  if (r.ai === "unconfirmed") return "bad-citation";
  if (r.ai === "cant_tell" && r.rule === "cited-kept") return "cant-tell-cited";
  if (isEvidence(r.ai) && !isEvidence(r.key)) return "key?"; // the key names no line, so every line the model cites is one the key did not name
  if ((r.key === "met" && r.ai === "partly") || (r.key === "partly" && r.ai === "met")) return "met-vs-partly";
  if (r.key === "partly" && r.ai === "missing") return "partly-vs-missing";
  return "other";
}

export function countsByCause(rows: Detail[]): { total: number; byCause: Partial<Record<Cause49, number>>; byType: Record<string, Partial<Record<Cause49, number>>> } {
  const byCause: Partial<Record<Cause49, number>> = {};
  const byType: Record<string, Partial<Record<Cause49, number>>> = {};
  let total = 0;
  for (const r of rows) {
    const c = causeOf49(r);
    if (c === null) continue;
    total++;
    byCause[c] = (byCause[c] ?? 0) + 1;
    (byType[r.type] ??= {})[c] = (byType[r.type]?.[c] ?? 0) + 1;
  }
  return { total, byCause, byType };
}

export const SECTION49_HEADING = "## MATCH-1, Qwen, fresh";

const pct = (n: number, d: number) => (d === 0 ? "n/a" : `${((100 * n) / d).toFixed(1)}%`);
const ids = (l: string[]) => (l.length === 0 ? "-" : l.join(", "));
const num = (id: string) => Number(id.replace(/\D/g, ""));

export function renderMatch1Section(o: { model: string; source: string; rows: Detail[] }): string {
  const rows = o.rows;
  const aligned = rows.filter((r) => r.ai !== "none");
  const disagree = rows.filter((r) => causeOf49(r) !== null).sort((a, b) => num(a.pair) - num(b.pair) || num(a.requirement) - num(b.requirement));
  const agree = aligned.length - disagree.length;
  const counts = countsByCause(rows);
  const out: string[] = [SECTION49_HEADING, ""];
  out.push(`Model: ${o.model}. Source: ${o.source}: the saved answers of the fresh run, scored with the id read and the can't-tell rule after the model (lib/v2/cantTellRule.ts). Saved answers only: no AI call. Rows name a pair and a requirement id; the words are in the owner's local files. The keys are not changed here.`, "");
  out.push(`- Key requirements: ${rows.length}. Lined up with a requirement of the AI's reading: ${aligned.length}. Not lined up: ${rows.length - aligned.length} (not compared).`);
  out.push(`- Of the ${aligned.length} compared: ${agree} agree with the key (${pct(agree, aligned.length)}), ${disagree.length} disagree.`, "");
  out.push("### Key status against model status, all types", "", ...table(rows), "");
  out.push("### The same for each type", "");
  for (const t of REQ_TYPES) {
    const n = rows.filter((r) => r.type === t).length;
    if (n === 0) continue;
    const al = rows.filter((r) => r.type === t && r.ai !== "none");
    const bad = al.filter((r) => causeOf49(r) !== null).length;
    out.push(`**${t}** (${n} key requirements, ${al.length} compared, ${al.length - bad} agree: ${pct(al.length - bad, al.length)})`, "", ...table(rows, t), "");
  }
  out.push(`### Each of the ${disagree.length} disagreements`, "", "The key's line ids are the lines the key names as evidence (none for missing and can't tell); the model's are the lines it cited, after the check. A row marked key? may be the key's mistake: the reviewer reads those in the local files and decides; no key is changed here.", "");
  out.push("| # | Pair | Requirement | Type | Key | Model | Key's lines | Model's lines | Cause |", "|---|---|---|---|---|---|---|---|---|");
  disagree.forEach((r, i) => out.push(`| ${i + 1} | ${r.pair} | ${r.requirement} | ${r.type} | ${ROW[r.key]} | ${ROW[r.ai]} | ${ids(r.keyLines)} | ${ids(r.modelLines)} | ${CAUSES49[causeOf49(r)!]} |`));
  out.push("");
  out.push(`### Counts by cause and by type (${disagree.length} disagreements)`, "");
  const types = REQ_TYPES.filter((t) => counts.byType[t]);
  out.push(`| Cause | ${types.join(" | ")} | all | Share |`, `|---|${types.map(() => "---").join("|")}|---|---|`);
  for (const c of Object.keys(CAUSES49) as Cause49[]) out.push(`| ${CAUSES49[c]} | ${types.map((t) => counts.byType[t]?.[c] ?? 0).join(" | ")} | ${counts.byCause[c] ?? 0} | ${pct(counts.byCause[c] ?? 0, disagree.length)} |`);
  out.push(`| all | ${types.map((t) => Object.values(counts.byType[t] ?? {}).reduce((a, b) => a + b, 0)).join(" | ")} | ${counts.total} | 100.0% |`, "");
  const other = disagree.filter((r) => causeOf49(r) === "other");
  if (other.length > 0) {
    const by = new Map<string, number>();
    for (const r of other) by.set(`${ROW[r.key]} → ${ROW[r.ai]}`, (by.get(`${ROW[r.key]} → ${ROW[r.ai]}`) ?? 0) + 1);
    out.push(`What other holds (key → model): ${[...by.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}: ${n}`).join("; ")}.`, "");
  }
  const bare = disagree.filter((r) => r.ai === "cant_tell" && r.rule !== "cited-kept" && r.modelLines.length === 0 && r.modelType !== undefined);
  if (bare.length > 0) {
    const left = bare.filter((r) => r.modelType === "quality" || r.modelType === "logistics");
    out.push(`Of the ${bare.length} rows where the model said can't tell with no cited line, ${left.length} are of a type the rule leaves (the model's own type is quality or logistics); in ${left.filter((r) => r.modelType !== r.type).length} of them the model's type differs from the key's.`, "");
  }
  const keyRows = disagree.filter((r) => causeOf49(r) === "key?");
  if (keyRows.length > 0) out.push(`The ${keyRows.length} key? rows, by the key's status: ${["missing", "cant_tell"].map((s) => `${ROW[s]} ${keyRows.filter((r) => r.key === s).length}`).join(", ")}; by the model's: ${["met", "partly"].map((s) => `${s} ${keyRows.filter((r) => r.ai === s).length}`).join(", ")}.`, "");
  return out.join("\n");
}

// The section goes AFTER the older text; the older text is never changed. A section from an earlier writing is the last one and is replaced.
export function withSection49(original: string, section: string): string {
  const at = original.indexOf(`\n${SECTION49_HEADING}`);
  const kept = (at >= 0 ? original.slice(0, at) : original).replace(/\n*$/, "");
  return `${kept}\n\n${section.replace(/\n*$/, "")}\n`;
}

export { confusion };
