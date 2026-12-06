import { AI_STATUSES, CAUSE_TEXT, KEY_STATUSES, causeCounts, confusion, largest, type AiStatus, type Cause, type MatchRow } from "./matchErrors";
import { REQ_TYPES } from "./schemas";

// CR-47 part A: the text of docs/v2/MATCH-ERRORS.md, from rows only. Pure. No requirement text and no CV text is ever passed in: rows name a pair and a requirement id.

export type ErrorRun = { title: string; model: string; source: string; rows: MatchRow[]; pairsWithoutAnswer: string[]; echoedNoResult: number };

const COLUMN: Record<AiStatus, string> = { met: "met", partly: "partly", missing: "missing", cant_tell: "can't tell", unconfirmed: "refused by the check", none: "no fitting requirement" };
const ROW: Record<string, string> = { met: "met", partly: "partly", missing: "missing", cant_tell: "can't tell" };
const pct = (n: number, d: number) => (d === 0 ? "n/a" : `${((100 * n) / d).toFixed(1)}%`);

export function table(rows: MatchRow[], type?: (typeof REQ_TYPES)[number]): string[] {
  const c = confusion(rows, type);
  const out = [`| Key \\ model | ${AI_STATUSES.map((a) => COLUMN[a]).join(" | ")} | all |`, `|---|${AI_STATUSES.map(() => "---").join("|")}|---|`];
  for (const k of KEY_STATUSES) {
    const total = AI_STATUSES.reduce((n, a) => n + c[k][a], 0);
    out.push(`| ${ROW[k]} | ${AI_STATUSES.map((a) => c[k][a]).join(" | ")} | ${total} |`);
  }
  return out;
}

export function renderRun(run: ErrorRun): string[] {
  const rows = run.rows;
  const aligned = rows.filter((r) => r.ai !== "none");
  const agree = aligned.filter((r) => r.cause === null).length;
  const disagree = aligned.length - agree;
  const causes = causeCounts(rows);
  const out: string[] = [`## ${run.title}`, "", `Model: ${run.model}. Source: ${run.source}.`, ""];
  out.push(`- Pairs with a matching answer: ${new Set(rows.map((r) => r.pair)).size}${run.pairsWithoutAnswer.length > 0 ? ` (no matching to read for ${run.pairsWithoutAnswer.join(", ")}: its ad reading did not answer)` : ""}.`);
  out.push(`- Key requirements in those pairs: ${rows.length}. Lined up with a requirement of the AI's reading: ${aligned.length}. Not lined up: ${rows.length - aligned.length}.`);
  out.push(`- Of the ${aligned.length} lined up (the bar's "compared"): ${agree} agree with the key (${pct(agree, aligned.length)}), ${disagree} disagree.`, "");
  out.push("### Key status against model status, all types", "", ...table(rows), "");
  out.push("### The same for each type", "");
  for (const t of REQ_TYPES) {
    const n = rows.filter((r) => r.type === t).length;
    if (n === 0) continue;
    const al = rows.filter((r) => r.type === t && r.ai !== "none");
    const ag = al.filter((r) => r.cause === null).length;
    out.push(`**${t}** (${n} key requirements, ${al.length} lined up, ${ag} agree: ${pct(ag, al.length)})`, "", ...table(rows, t), "");
  }
  out.push("### Where the disagreements come from", "", `| Cause | Count | Share of the ${disagree} disagreements |`, "|---|---|---|");
  const order: Cause[] = ["no-result", "cant-tell-non-quality", "met-vs-partly", "bad-citation", "other"];
  for (const c of order) out.push(`| ${CAUSE_TEXT[c]} | ${causes[c] ?? 0} | ${pct(causes[c] ?? 0, disagree)} |`);
  out.push(`| ${CAUSE_TEXT["not-aligned"]} | ${causes["not-aligned"] ?? 0} | not part of the ${disagree} |`, "");
  if ((causes["no-result"] ?? 0) > 0) out.push(`Of the ${causes["no-result"]} with no result under their id, ${run.echoedNoResult} are answered in the model's own words: its \`requirement\` field holds the whole requirement line ("R3: [must, tool] ...") and not only the id "R3", so the check, which looks for the id, finds nothing and fills in "can't tell". The model did judge them; its statuses are in the saved answer.`, "");
  const other = rows.filter((r) => r.cause === "other");
  if (other.length > 0) {
    const by = new Map<string, number>();
    for (const r of other) by.set(`${ROW[r.key]} → ${COLUMN[r.ai]}`, (by.get(`${ROW[r.key]} → ${COLUMN[r.ai]}`) ?? 0) + 1);
    out.push(`What "other" holds (key → model): ${[...by.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}: ${n}`).join("; ")}.`, "");
  }
  const weak = aligned.filter((r) => r.cause !== null && r.similarity < 1).length;
  out.push(`Side note: ${weak} of the ${disagree} disagreements sit on a lined-up pair of requirements whose quotes are only partly alike (similarity under 1), so some of them may be a wrong line-up and not a wrong judgement.`, "");
  const list = (title: string, picked: MatchRow[]) => {
    out.push(title, "", "| # | Pair | Requirement | Group | Type | Key | Model | Model before the check | Cause |", "|---|---|---|---|---|---|---|---|---|");
    picked.forEach((r, i) => out.push(`| ${i + 1} | ${r.pair} | ${r.requirement} | ${r.group} | ${r.type} | ${ROW[r.key]} | ${COLUMN[r.ai]} | ${r.asked === "none" ? "no result" : r.asked === "cant_tell" ? "can't tell" : r.asked} | ${CAUSE_TEXT[r.cause!].split(" (")[0].split(" under")[0]} |`));
    out.push("");
  };
  list("### The 10 largest disagreements", largest(rows, 10));
  if ((causes["no-result"] ?? 0) > 0) list("### The 10 largest, leaving out the rows with no result (the model's own judgement)", largest(rows, 10, true));
  return out;
}

export function renderMatchErrors(runs: ErrorRun[]): string {
  const out = [
    "# Why matching fails (CR-47, part A)",
    "",
    "Read from the saved answers only: no AI call, no new run. The keys are the ones in force (amended once, docs/v2/KEYS-AMENDMENT.md); the keys and the bars are not changed here.",
    "",
    "**Words are not quoted.** The reviewer asked for short quotes beside the 10 largest disagreements. The rules of this repository forbid copying ad, CV or key text into any file, so each row is named by pair and requirement id, with its group, type and the two statuses. The words are in the owner's local files under those names (the pair key `fixtures/answer-keys/v2/pairs/<pair>.key.txt` and the ad key of the pair's ad).",
    "",
    "How a disagreement is given a cause (first that fits): the check refused the model's citation; the model said \"can't tell\" for a requirement that is not a quality; the two are met and partly; anything else. A key requirement that no requirement of the model's ad reading fits is \"not lined up\": the bar leaves it out, and it is counted apart.",
    "",
    "How the largest are ranked: met against missing is 2 apart, met against partly or partly against missing is 1; a status that is not on that scale (can't tell, refused by the check) is 2 from met and from missing and 1 from partly. Ties go to a must before a nice before a task, then to the pair and requirement number.",
    "",
  ];
  for (const r of runs) out.push(...renderRun(r));
  return out.join("\n");
}
