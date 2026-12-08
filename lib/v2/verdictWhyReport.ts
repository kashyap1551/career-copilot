import { explain, flipAll, flipEffects, type Explained, type Flip, type WhyRow } from "./verdictWhy";
import { LEVELS, levelDistance, type Group, type Level, type ReqType, type Status } from "./verdict";

// CR-49 part B: the text of docs/v2/MATCH-VERDICTS.md. Pure: ids, groups, types, statuses and counts; no requirement text, no CV text.

export type KeyRow = { id: string; group: Group; type: ReqType; status: Status };
export type Extra = { id: string; group: Group; type: ReqType; status: Status };
export type PairWhy = {
  pair: string;
  scoredKeyLevel: Level; // the key's level as the scorer computed it (lib/v2/score.ts)
  keyFromStatuses: Level; // verdict.ts run on the key's statuses here
  aiLevel: Level; // the model's level as the scorer computed it
  distance: number;
  same: boolean;
  key: Explained;
  ai: Explained;
  flips: Flip[];
  all: { level: Level; changed: number };
  keyOnly: Extra[]; // key requirements the model's reading did not find
  aiOnly: Extra[]; // requirements of the model's reading that the key does not have
  warning: string | null;
};

export function buildPairWhy(o: { pair: string; scoredKeyLevel: Level; scoredAiLevel: Level; keyRows: KeyRow[]; aiRows: WhyRow[] }): PairWhy {
  const key = explain(o.keyRows);
  const ai = explain(o.aiRows.map((r) => ({ group: r.group, type: r.type, status: r.ai })));
  const known = new Set(o.aiRows.map((r) => r.id));
  const mismatch = [key.level !== o.scoredKeyLevel ? `the key's level from its statuses (${key.level}) does not match the scorer's (${o.scoredKeyLevel})` : null, o.aiRows.length > 0 && ai.level !== o.scoredAiLevel ? `the model's level from its statuses (${ai.level}) does not match the scorer's (${o.scoredAiLevel})` : null].filter((x): x is string => x !== null);
  return {
    pair: o.pair,
    scoredKeyLevel: o.scoredKeyLevel,
    keyFromStatuses: key.level,
    aiLevel: o.scoredAiLevel,
    distance: levelDistance(o.scoredKeyLevel, o.scoredAiLevel),
    same: o.scoredKeyLevel === o.scoredAiLevel,
    key,
    ai,
    flips: flipEffects(o.aiRows),
    all: flipAll(o.aiRows),
    keyOnly: o.keyRows.filter((k) => !known.has(k.id)),
    aiOnly: o.aiRows.filter((r) => r.key === null).map((r) => ({ id: r.id, group: r.group, type: r.type, status: r.ai })),
    warning: mismatch.length === 0 ? null : mismatch.join("; "),
  };
}

const num = (id: string) => Number(id.replace(/\D/g, ""));
const pct = (e: Explained) => (e.percent === null ? "n/a" : `${e.percent.toFixed(1)}%`);

function counts(key: Explained, ai: Explained): string[] {
  const row = (name: string, f: (e: Explained) => string | number) => `| ${name} | ${f(key)} | ${f(ai)} |`;
  return [
    "| Count the rule used | The key's statuses | The model's |",
    "|---|---|---|",
    row("Must-haves (qualities left out)", (e) => e.mustTotal),
    row("Must-haves judged (met, partly or missing)", (e) => e.mustJudged),
    row("Must-haves met", (e) => e.mustMet),
    row("Must-haves partly", (e) => e.mustPartly),
    row("Must-haves missing", (e) => e.mustMissing),
    row("Must-haves can't tell", (e) => e.mustCantTell),
    row("Nice-to-haves judged", (e) => e.niceJudged),
    row("Nice-to-haves met", (e) => e.niceMet),
    row("Judged in all", (e) => e.judged),
    row("Half-points of the musts (met 2, partly 1) out of the most possible", (e) => `${e.points} of ${e.full}`),
    row("Share of the judged must-haves", pct),
    row("Blocker (a language or logistics must is missing)", (e) => (e.blocker ? "yes" : "no")),
    row("Level", (e) => e.level),
    row("The rule that decided", (e) => e.rule),
    row("What the next level up needs", (e) => e.toNext ?? "-"),
  ];
}

export function renderVerdicts(o: { model: string; pairs: PairWhy[] }): string {
  const out: string[] = [
    `# Why the verdicts are too generous (CR-49, part B), ${o.model}`,
    "",
    "Read from the saved answers only: no AI call. Statuses are those after the id read and the can't-tell rule (the MATCH-1 numbers). Rows are named by pair and requirement id; no word of an ad or a CV is quoted. The verdict rule is lib/v2/verdict.ts (Strong 85, Good 65, Stretch 40 of the judged must-haves; a missing language or logistics must is a blocker; qualities are never counted); nothing here decides anything.",
    "",
    "**What the first table can and cannot show.** The key's verdict of a pair is not written by hand: it is lib/v2/verdict.ts run on the key's statuses (the scorer does it, and the Day 0 plan says the keys' levels were recomputed with the same code). So the statement that the verdict from the key's statuses gives the key's level is true by construction and cannot test the rule against an independent judgement; what it does show is that the scorer and this report use the rule the same way.",
    "",
    "| Pair | Key's verdict | Verdict from the key's statuses | Model's verdict | Same level | Levels apart |",
    "|---|---|---|---|---|---|",
  ];
  for (const p of o.pairs) out.push(`| ${p.pair} | ${p.scoredKeyLevel} | ${p.keyFromStatuses} | ${p.aiLevel} | ${p.same ? "yes" : "no"} | ${p.distance} |`);
  const fromKey = o.pairs.filter((p) => p.keyFromStatuses === p.scoredKeyLevel).length;
  const wrong = o.pairs.filter((p) => !p.same);
  const higher = wrong.filter((p) => LEVELS.indexOf(p.aiLevel) > LEVELS.indexOf(p.scoredKeyLevel)).length;
  out.push("", `The verdict from the key's statuses gives the key's level in ${fromKey} of ${o.pairs.length} pairs. The model's verdict is at the key's level in ${o.pairs.length - wrong.length} of ${o.pairs.length}; it differs in ${wrong.length} (${wrong.map((p) => p.pair).join(", ") || "none"}), of which ${higher} are higher than the key's and ${wrong.length - higher} lower.`, "");
  for (const p of o.pairs.filter((x) => x.warning)) out.push(`WARNING ${p.pair}: ${p.warning}.`, "");
  for (const p of wrong) {
    out.push(`### ${p.pair}`, "", `Key: ${p.scoredKeyLevel}. Model: ${p.aiLevel}.`, "", ...counts(p.key, p.ai), "");
    const moving = p.flips.filter((f) => f.moves).sort((a, b) => num(a.id) - num(b.id));
    const still = p.flips.length - moving.length;
    out.push(`Rows whose status the model gave differently from the key (${p.flips.length}); each set alone to the key's status:`, "");
    if (p.flips.length > 0) {
      out.push("| Row | Group | Type | Model | Key | Level alone would give | Moves the verdict |", "|---|---|---|---|---|---|---|");
      for (const f of [...p.flips].sort((a, b) => Number(b.moves) - Number(a.moves) || num(a.id) - num(b.id))) out.push(`| ${f.id} | ${f.group} | ${f.type} | ${f.from.replace("_", " ")} | ${f.to.replace("_", " ")} | ${f.before} → ${f.after} | ${f.moves ? "yes" : "no"} |`);
      out.push("");
    }
    out.push(`${moving.length} of those rows move the verdict by themselves, ${still} do not. All ${p.all.changed} set to the key's status together: ${p.all.level}.`);
    const show = (x: Extra[]) => x.map((e) => `${e.id} (${e.group}, ${e.type}, ${e.status.replace("_", " ")})`).join(", ");
    out.push(`Found by the key only (not in the model's reading; its status is the key's): ${p.keyOnly.length === 0 ? "none" : show(p.keyOnly)}.${p.aiOnly.length > 0 ? ` In the model's reading only (its status is the model's): ${show(p.aiOnly)}.` : ""}`, "");
  }
  return out.join("\n");
}
