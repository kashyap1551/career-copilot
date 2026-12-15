import type { LogicalLine } from "./logicalLines";
import { quoteInText, quoteNearText, stripForQuote } from "./quoteInText";
import type { AdRead, CvRead, MatchAnswer } from "./schemas";
import type { Status } from "./verdict";

// CR-44 part E (docs/V2-PRD.md sections 3 and 4.3): what the plain code decides about what the AI answered. Nothing the code refuses is dropped silently:
// it is kept and marked, so the page can show it as "couldn't confirm" (principle 3). Pure code.

export type CheckedRequirement = AdRead["requirements"][number] & { id: string; inAd: boolean };

// An ad requirement whose quote is not in the ad is marked inAd false (invented); the rest keep their number R1, R2, ... in the AI's order.
// CR-52: generic, so that a reading with more fields on each requirement (lib/v2/schemasE.ts) keeps them; for the earlier reading it returns what it always did.
export function checkAdRead<R extends AdRead["requirements"][number]>(read: { requirements: R[] }, adText: string): (R & { id: string; inAd: boolean })[] {
  return read.requirements.map((r, i) => ({ ...r, id: `R${i + 1}`, inAd: quoteInText(r.quote, adText) }));
}

// CR-106: a title, company or location line is never a requirement. The reading gives the ad's title and company itself; a requirement whose quote lies wholly inside one of the ad's first two lines, when that
// line also holds the title or the company as the reading gave them, is that header line read as a requirement ("Can't tell", and one more must-have in the count). It is taken out before the
// requirements are numbered, and it is not counted as left out, because it was never one. Only an ad of at least three lines has header lines of its own (a one-line ad holds its requirements in its only
// line), and a reading with no title and no company leaves everything as it is. Pure code; the AI's instruction text is not touched.
const HEADER_LINES = 2;
const MIN_AD_LINES = 3;
export function withoutHeaderLines<R extends { quote: string }>(read: { title: string | null; company: string | null; requirements: R[] }, adText: string): R[] {
  const lines = adText.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length < MIN_AD_LINES) return read.requirements;
  const names = [read.title, read.company].flatMap((n) => (n && stripForQuote(n) !== "" ? [stripForQuote(n)] : []));
  if (names.length === 0) return read.requirements;
  const headers = lines.slice(0, HEADER_LINES).filter((l) => names.some((n) => ` ${stripForQuote(l)} `.includes(` ${n} `)));
  return read.requirements.filter((r) => !headers.some((l) => quoteInText(r.quote, l)));
}

export type CheckedResult = {
  requirement: string;
  asked: MatchAnswer["results"][number]["status"] | "none"; // what the AI said ("none": it gave no result for the requirement)
  status: Status; // after the check
  refused: "no-line" | "unknown-line" | "quote-not-in-line" | null;
  lines: string[];
  typo?: string; // CR-75: the CV's own words, when the AI's quote was matched to them despite a small misspelling (only then is the field there)
};

// Every requirement gets one result. A met or partly without a real line, or whose quote is not in the cited lines, is refused and becomes "unconfirmed".
// A requirement the AI gave no result for is "cant_tell". A status of missing or cant_tell stands as it is; the cited lines of those are ignored.
export function checkMatch(answer: MatchAnswer, requirementIds: string[], lines: LogicalLine[]): CheckedResult[] {
  const byId = new Map(lines.map((l) => [l.id, l.text]));
  const first = new Map<string, MatchAnswer["results"][number]>();
  for (const r of answer.results) if (requirementIds.includes(r.requirement) && !first.has(r.requirement)) first.set(r.requirement, r);
  return requirementIds.map((id) => {
    const r = first.get(id);
    if (!r) return { requirement: id, asked: "none", status: "cant_tell", refused: null, lines: [] };
    if (r.status === "missing" || r.status === "cant_tell") return { requirement: id, asked: r.status, status: r.status, refused: null, lines: [] };
    const cited = [...new Set(r.lines)];
    const refuse = (why: NonNullable<CheckedResult["refused"]>): CheckedResult => ({ requirement: id, asked: r.status, status: "unconfirmed", refused: why, lines: cited });
    if (cited.length === 0) return refuse("no-line");
    if (cited.some((l) => !byId.has(l))) return refuse("unknown-line");
    if (r.quote === null) return refuse("quote-not-in-line");
    const text = cited.map((l) => byId.get(l)!).join(" ");
    if (quoteInText(r.quote, text)) return { requirement: id, asked: r.status, status: r.status, refused: null, lines: cited };
    // CR-75: not word for word: is it the line's own misspelling? What is then shown and counted is the CV's words, and the zero-tolerance check runs on THEM, so nothing is let in that is not in the line
    const own = cited.map((l) => quoteNearText(r.quote!, byId.get(l)!)).find((span) => span !== null) ?? null;
    if (own === null || !quoteInText(own, text)) return refuse("quote-not-in-line");
    return { requirement: id, asked: r.status, status: r.status, refused: null, lines: cited, typo: own };
  });
}

// How many of the line numbers the CV reading cites do not exist.
export function checkCvRead(read: CvRead, lines: LogicalLine[]): { cited: number; unknown: number } {
  const known = new Set(lines.map((l) => l.id));
  const all = [
    ...(read.location ? read.location.lines : []),
    ...read.languages.flatMap((x) => x.lines),
    ...read.education.flatMap((x) => x.lines),
    ...read.experience.flatMap((x) => x.lines),
    ...read.projects.flatMap((x) => x.lines),
    ...read.skills.flatMap((x) => x.lines),
  ];
  return { cited: all.length, unknown: all.filter((l) => !known.has(l)).length };
}
