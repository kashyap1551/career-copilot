// CR-137 (docs/rounds/CR-135.md, the four weight-3 findings): what a status needs beside it. Plain code from what the check already gave. NOTES ONLY: no status and no count changes here. No AI, no network.

import { languageDemands } from "../languageRule";
import { SETTLE_YOURSELF } from "../plan/closeWording";
import type { LiveRow } from "./pipeline";
import { NOTE_BARE, NOTE_LEVEL, NOTE_READ_AS, NOTE_UNCONFIRMED } from "./rowNoteWording";

export const YEARS = /\d+\+?\s*(years?|Jahre)/i;
const LEVEL = /\b(confident|strong|excellent|advanced|expert|very good|fluent|proficient|sicher\w*|sehr gut\w*|fundiert\w*)\b/i;

// a line that only names things: "Tableau", "Skills: SQL, Python, Excel"
export const bare = (line: string) =>
  line
    .replace(/^[^:]{1,30}:/, "")
    .split(/[,;·|]/)
    .every((item) => item.replace(/^[\s•*-]+/, "").split(/\s+/).filter(Boolean).length <= 3);

export function rowNote(row: LiveRow): string | null {
  if (row.status === "unconfirmed") return NOTE_UNCONFIRMED;
  if (row.status === "cant_tell" && row.type === "logistics") return SETTLE_YOURSELF; // CR-150: hours or a permit: still counted as before, and the person is told who can answer
  // CR-150: a level the ad asks in a word ("good", "fließend") is read on the scale from A1 to C2: a Missing says which level that was
  if (row.status === "missing" && row.type === "language" && !/\b[abc][12]\b/i.test(row.quote)) {
    const asked = languageDemands(row.quote);
    return asked.length === 1 ? NOTE_READ_AS(asked[0].level) : null;
  }
  if (row.status !== "met" || row.type === "language" || row.type === "logistics" || row.lines.length === 0) return null;
  if (LEVEL.test(row.quote)) return row.lines.some((l) => LEVEL.test(l.text)) ? null : NOTE_LEVEL;
  return row.type === "tool" && row.lines.every((l) => bare(l.text)) ? NOTE_BARE : null;
}

export const yearsShort = (rows: LiveRow[]): LiveRow | null => rows.find((r) => r.group === "must" && r.type === "experience" && r.status === "partly" && YEARS.test(r.quote)) ?? null;
