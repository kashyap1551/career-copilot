// CR-132 (part 5, findings F6 and F7): the advice and the interview prep are answers of their own, and either may come without a CV line where the check already proved one. Then the check's
// own lines are shown: the CV's text, word for word, with no hint beside it. Pure code.

type Line = { id: string; text: string };
type Proven = { id: string; lines: Line[] };

const MAX_POINTS = 4;
const linesFor = (rows: Proven[], id: string): Line[] => rows.find((r) => r.id === id)?.lines ?? [];

export const withCheckLines = <T extends { id: string; closest: Line | null }>(items: T[], rows: Proven[]): T[] => items.map((item) => (item.closest ? item : { ...item, closest: linesFor(rows, item.id)[0] ?? null }));

export const withCheckPoints = <T extends { requirement: string; outline: (Line & { say: string | null })[] }>(items: T[], rows: Proven[]): T[] =>
  items.map((item) => (item.outline.length > 0 ? item : { ...item, outline: linesFor(rows, item.requirement).slice(0, MAX_POINTS).map((l) => ({ id: l.id, text: l.text, say: null })) }));
