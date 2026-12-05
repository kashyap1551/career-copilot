import { containsContactDetails } from "../cv/redact";
import type { PackRequest } from "../schemas/pack";
import { voiceOf } from "./packLanguage";
import { PACK_MAX_COMPANY_CHARS, PACK_MAX_LINE_CHARS, PACK_MAX_LINES, PACK_MAX_REQUIREMENT_CHARS, PACK_MAX_REQUIREMENTS, PACK_MAX_TITLE_CHARS } from "./packLimits";

export { PACK_MAX_LINES, PACK_MAX_REQUIREMENTS };

// One requirement as the fit report shows it (the report's picks, app/summary.ts, have this shape; lib/ takes nothing from app/).
export type PackPick = { quote: string; importance: "must" | "nice"; state: "met" | "partly" | "missing" | "unjudged"; lines: number[] };

// CR-32 (docs/PLAN-INTERVIEW-PACK.md section 2): what ONE interview pack sends. Pure code: no AI, no network, no storage. The fit report decides what is
// met and missing (its picks, app/summary.ts); this only chooses and cuts.
//  - CR-33: the language of the pack and, for German, the form of address, read by code from the requirement words sent.
//  - The ad: its title and company, and the words of up to 12 requirements, must-haves first, each with what the report found and the CV lines it cites.
//    The ad's whole text is never taken.
//  - The CV: up to 30 lines, each with its own line number: first the lines the report cites (must-haves first), then the lines of the kept skills, then
//    the other lines in order. A line is cut to 200 characters.
//  - A line that would be sent and holds an email address, a phone number or a web link (before the cut): nothing is built, so nothing can be sent.
//    The ad's words are not cleaned.

export type PackBuild =
  | { kind: "ready"; request: PackRequest; leftOut: { requirements: number; lines: number } }
  | { kind: "contact" }
  | { kind: "nothing" }; // no CV line or no requirement: there is nothing to make a pack from

const oneLine = (t: string) => t.replace(/\s+/g, " ").trim();
// Cut to at most `max` characters, never through the middle of a pair of code units.
const cut = (t: string, max: number) => {
  const s = t.slice(0, max);
  return (/[\uD800-\uDBFF]$/.test(s) ? s.slice(0, -1) : s).trim();
};

export function buildPackRequest(input: { title: string; company: string; picks: PackPick[]; cvLines: string[]; skillLines: number[] }): PackBuild {
  const ordered = [...input.picks.filter((p) => p.importance === "must"), ...input.picks.filter((p) => p.importance === "nice")].filter((p) => oneLine(p.quote) !== "");
  const filled = (n: number) => Number.isInteger(n) && (input.cvLines[n - 1] ?? "").trim() !== "";
  const all = input.cvLines.map((_, i) => i + 1);
  const byPriority = [...new Set([...ordered.flatMap((p) => p.lines), ...input.skillLines, ...all])].filter(filled);
  if (byPriority.length === 0 || ordered.length === 0) return { kind: "nothing" };

  const chosen = byPriority.slice(0, PACK_MAX_LINES);
  if (chosen.some((n) => containsContactDetails(input.cvLines[n - 1]))) return { kind: "contact" };
  const lines = chosen.map((n) => ({ n, text: cut(oneLine(input.cvLines[n - 1]), PACK_MAX_LINE_CHARS) }));
  if (lines.some((l) => containsContactDetails(l.text))) return { kind: "contact" };

  const requirements = ordered.slice(0, PACK_MAX_REQUIREMENTS).map((p, i) => ({
    id: i + 1,
    text: cut(oneLine(p.quote), PACK_MAX_REQUIREMENT_CHARS),
    importance: p.importance,
    result: p.state,
    lines: p.lines.filter((n) => chosen.includes(n)),
  }));

  return {
    kind: "ready",
    request: { title: cut(oneLine(input.title), PACK_MAX_TITLE_CHARS), company: cut(oneLine(input.company), PACK_MAX_COMPANY_CHARS), ...voiceOf(requirements.map((r) => r.text)), requirements, lines },
    leftOut: { requirements: ordered.length - requirements.length, lines: byPriority.length - chosen.length },
  };
}
