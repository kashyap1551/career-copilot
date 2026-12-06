import type { CheckedRequirement, CheckedResult } from "./check";
import type { AdKey, PairKey } from "./keys";
import { mapKeyToRead, similarity } from "./score";
import type { Group, ReqType, Status } from "./verdict";

// CR-47 part A: why the matching disagrees with the key. Pure code over a saved run: no AI, no network. A row is plain data (pair, requirement id, type, group, the
// two statuses, a cause): it holds no requirement text and no CV text, so the report that is built from rows can be committed.

export type KeyStatus = "met" | "partly" | "missing" | "cant_tell";
export type AiStatus = Status | "none"; // "none": no requirement of the AI's reading fits the key's requirement (an alignment miss of our scoring)
export type Cause = "no-result" | "cant-tell-non-quality" | "met-vs-partly" | "not-aligned" | "bad-citation" | "other";

export type MatchRow = {
  pair: string;
  requirement: string; // the key's id: r1, r2, ...
  group: Group;
  type: ReqType;
  key: KeyStatus;
  ai: AiStatus; // after the check
  asked: CheckedResult["asked"]; // what the AI said before the check
  refused: CheckedResult["refused"];
  similarity: number; // how well the AI's quote fits the key's; 0 when none fits
  gap: number;
  cause: Cause | null; // null: the two agree
};

const SCALE: Partial<Record<Status, number>> = { missing: 0, partly: 1, met: 2 };

// How far apart two statuses are. Met, partly and missing sit on one scale (met and missing 2 apart). A status that is not on it (cant_tell, unconfirmed) is 2 away from
// met and missing, 1 away from partly and from the other off-scale status. A requirement of kind "can't tell" against "met" is 2: the AI claims what the key does not.
export function gapOf(key: Status, ai: Status): number {
  const a = SCALE[key];
  const b = SCALE[ai];
  if (a !== undefined && b !== undefined) return Math.abs(a - b);
  if (a === undefined && b === undefined) return key === ai ? 0 : 1;
  const onScale = a !== undefined ? a : b!;
  return onScale === 1 ? 1 : 2;
}

function causeOf(key: KeyStatus, ai: AiStatus, type: ReqType, refused: CheckedResult["refused"], asked: CheckedResult["asked"]): Cause | null {
  if (ai === "none") return "not-aligned";
  // the matching answer holds no result under this requirement's id: the check fills in "can't tell". Told apart from a "can't tell" the model really gave.
  if (asked === "none") return ai === key ? null : "no-result";
  if (ai === key) return null;
  if (refused !== null || ai === "unconfirmed") return "bad-citation";
  if (ai === "cant_tell" && type !== "quality") return "cant-tell-non-quality";
  if ((key === "met" && ai === "partly") || (key === "partly" && ai === "met")) return "met-vs-partly";
  return "other";
}

// One row for each requirement of the key. `results` are the AI's results after the check (checkMatch, or the CR-47 rule on top of it).
export function matchRows(pair: PairKey, key: AdKey, checked: CheckedRequirement[], results: CheckedResult[]): MatchRow[] {
  const map = mapKeyToRead(key, checked);
  return key.requirements.map((k, i) => {
    const keyStatus = pair.rows.find((r) => r.requirement === k.id)!.status as KeyStatus;
    const found = map[i] >= 0 ? checked[map[i]] : null;
    const result = found ? results.find((r) => r.requirement === found.id) : undefined;
    const ai: AiStatus = !found ? "none" : result ? result.status : "cant_tell";
    return {
      pair: pair.id,
      requirement: k.id,
      group: k.group,
      type: k.type,
      key: keyStatus,
      ai,
      asked: result ? result.asked : "none",
      refused: result ? result.refused : null,
      similarity: found ? similarity(k.quote, found.quote) : 0,
      gap: ai === "none" ? 0 : gapOf(keyStatus, ai),
      cause: causeOf(keyStatus, ai, k.type, result ? result.refused : null, result ? result.asked : "none"),
    };
  });
}

// How many disagreements have each cause (rows that agree are not counted). Only causes that occur are listed.
export function causeCounts(rows: MatchRow[]): Partial<Record<Cause, number>> {
  const out: Partial<Record<Cause, number>> = {};
  for (const r of rows) if (r.cause) out[r.cause] = (out[r.cause] ?? 0) + 1;
  return out;
}

export const KEY_STATUSES: KeyStatus[] = ["met", "partly", "missing", "cant_tell"];
export const AI_STATUSES: AiStatus[] = ["met", "partly", "missing", "cant_tell", "unconfirmed", "none"];

// key status (rows) against the AI's status (columns); for all rows or for one type
export function confusion(rows: MatchRow[], type?: ReqType): Record<KeyStatus, Record<AiStatus, number>> {
  const out = Object.fromEntries(KEY_STATUSES.map((k) => [k, Object.fromEntries(AI_STATUSES.map((a) => [a, 0]))])) as Record<KeyStatus, Record<AiStatus, number>>;
  for (const r of rows) if (type === undefined || r.type === type) out[r.key][r.ai]++;
  return out;
}

const GROUP_RANK: Record<Group, number> = { must: 0, nice: 1, task: 2 };
const num = (id: string) => Number(id.replace(/\D/g, ""));

// The `n` largest disagreements among aligned rows: widest gap first, then must, nice, task, then pair and requirement number.
// `answeredOnly` leaves out the rows with no result under their id, so that what is left is the model's own judgement.
export function largest(rows: MatchRow[], n: number, answeredOnly = false): MatchRow[] {
  return rows
    .filter((r) => r.cause !== null && r.cause !== "not-aligned" && !(answeredOnly && r.cause === "no-result"))
    .sort((a, b) => b.gap - a.gap || GROUP_RANK[a.group] - GROUP_RANK[b.group] || num(a.pair) - num(b.pair) || num(a.requirement) - num(b.requirement))
    .slice(0, n);
}

export const CAUSE_TEXT: Record<Cause, string> = {
  "no-result": "the matching answer has no result under this requirement's id (the check fills in \"can't tell\")",
  "cant-tell-non-quality": "\"can't tell\" given for a requirement that is not a quality",
  "met-vs-partly": "met against partly (either way)",
  "not-aligned": "the AI's requirement did not line up with the key's (our scoring, not the AI's judgement; not counted in the status bar)",
  "bad-citation": "a cited line that does not hold the evidence (the check refused it)",
  other: "other",
};
