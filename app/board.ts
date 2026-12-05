import type { BuiltProfile } from "@/lib/cv/profile";
import type { Skill } from "@/lib/engine/types";
import { applicationOf, STATUSES, type Status } from "@/lib/saved/applications";
import type { CurrentStamps, SavedJob } from "@/lib/saved/types";
import { CSV_COLUMNS, STATUS_WORDS } from "@/lib/shell/boardWording";
import { openedReadings, rankedAdRows } from "./savedAdRows";

// CR-36 C: what the applications board shows, and its file. Pure: it reads the saved ads it is given and writes nothing. The title, the order and the fit
// level are those of the list of saved ads (app/savedAdRows.ts), so the two cannot disagree; without a profile in use no fit level is shown.

export type BoardRow = {
  id: string;
  title: string;
  company: string | null;
  fit: string | null; // the report's label; null: no profile in use, or it could not be worked out
  fitError: string | null;
  oldReading: string | null;
  savedOn: string;
  status: Status;
  nextStepDate: string | null;
  note: string;
};

export function boardRows(ads: SavedJob[], profile: BuiltProfile | null, skills: Skill[], stamps: CurrentStamps): BoardRow[] {
  const byId = new Map(ads.map((ad) => [ad.id, ad]));
  return rankedAdRows(openedReadings(ads, { stamps, skills }), profile, skills).rows.map((r) => {
    const ad = byId.get(r.id)!;
    return {
      id: r.id,
      title: ad.reading?.job?.title ?? r.titleLine,
      company: ad.reading?.job?.company ?? null,
      fit: r.levelText,
      fitError: r.errorLine,
      oldReading: r.oldReadingLine,
      savedOn: r.date,
      ...applicationOf(ad),
    };
  });
}

export type Filter = Status | "all";

export const rowsWithStatus = (rows: BoardRow[], filter: Filter) => (filter === "all" ? rows : rows.filter((r) => r.status === filter));

export function countByStatus(rows: BoardRow[]): Record<Filter, number> {
  const counts = { all: rows.length } as Record<Filter, number>;
  for (const s of STATUSES) counts[s] = rows.filter((r) => r.status === s).length;
  return counts;
}

// A spreadsheet runs a cell as a formula when it starts with =, +, - or @ (also their full-width forms), possibly after spaces, or with a tab or a line
// break. Such a cell gets an apostrophe in front, which the spreadsheet reads as "this is text". Every cell is quoted, so commas, quotes and line breaks stay
// inside it. The mark at the start of the file lets a spreadsheet read umlauts.
const RUNS = /^(?:[\t\r\n]|\s*[=+\-@＝＋－＠])/;
const cell = (value: string) => `"${(RUNS.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;

export function boardCsv(rows: BoardRow[]): string {
  const lines = [CSV_COLUMNS, ...rows.map((r) => [r.title, r.company ?? "", r.fit ?? "", r.savedOn, STATUS_WORDS[r.status], r.nextStepDate ?? "", r.note])];
  return `﻿${lines.map((l) => l.map(cell).join(",")).join("\r\n")}\r\n`;
}
