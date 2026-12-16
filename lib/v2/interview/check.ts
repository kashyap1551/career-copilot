// CR-90: what of the AI's interview answer may be shown. THE RULE: no outline line without a line of the CV. Pure code.
//  - An outline line: the model names a CV line and copies words from it. The words must be in that line (no forgiveness for spelling), and what is shown is the CV's whole line, never the model's text.
//    A line that is not there, words that are not in it, or the same line twice: dropped.
//  - A point is the line and, when it may be shown (hint.ts), its hint. CR-117 (the reviewer's decision, 16 Dec 2026) changed CR-91's rule: a hint that is empty or may not be shown is left out and the CV line stays, on its
//    own (say: null). The line is the CV's own text, so no claim is added. CR-91 dropped the whole point and counted it.
//  - A question: one line ending in "?" or ".", with no name or number that is not in the role, its requirement or the CV, and no words that say what the CV or the person said. About a gap it may also not
//    assume the thing was done. A question that fails is not shown, and is counted.
//  - Which requirement a question is about comes from the slot code made (plan.ts), never from the model.
// This is a set of rules, not a proof: it cannot tell every invented claim in a question or a point, and the page labels all of it as written by AI.

import type { LiveLine } from "../live/pipeline";
import { plain, wordsOf } from "../market/gapCheck";
import { quoteInText } from "../quoteInText";
import { bringsIn, hintOf } from "./hint";
import { MAX_POINTS, type InterviewAnswer, type Slot } from "./plan";

export type OutlineLine = { id: string; text: string; say: string | null };
export type PrepQuestion = Pick<Slot, "id" | "requirement" | "kind" | "status" | "quote" | "summary"> & { question: string; outline: OutlineLine[] };
export type InterviewResult = { items: PrepQuestion[]; asked: number; dropped: number; rejected: number };

const MAX_QUESTION = 240;

// words that claim something was already said or shown
const CLAIMS_SAID = /\b(you (mentioned|said|say|wrote|stated|listed|noted|told)|your (cv|résumé|resume|profile|application)|as you|since you|because you|given (that )?you|now that you)\b/i;
// about a gap: words that assume the thing was done
const ASSUMES_DONE =
  /\b(your (experience|background|expertise|work|knowledge|skills?|time|role|previous|past|current)|you've|you have (used|built|worked|led|managed|done|run|written|designed)|how did you|when you (used|built|worked|led|managed|did|ran|wrote|designed)|a time (when )?you)\b/i;

const lower = (words: string[]) => words.map((w) => w.toLowerCase());

// CR-116: the question is written in English, whatever language the CV is in (the instruction says so), so a German CV that says "Englisch" must let "English" stand in a question (N2 Q7 of the CR-110 run was dropped
// for it). A language's English name is known when a word of the role, the requirement or the CV starts with its German name ("Englisch", "Englischkenntnisse"). No other name is let in.
const LANGUAGE_NAMES: [string, string][] = [
  ["englisch", "english"], ["deutsch", "german"], ["französisch", "french"], ["spanisch", "spanish"], ["italienisch", "italian"], ["niederländisch", "dutch"], ["polnisch", "polish"],
  ["türkisch", "turkish"], ["russisch", "russian"], ["portugiesisch", "portuguese"], ["arabisch", "arabic"], ["chinesisch", "chinese"], ["japanisch", "japanese"],
];
const withLanguageNames = (known: Set<string>): Set<string> => {
  const out = new Set(known);
  for (const [german, english] of LANGUAGE_NAMES) if ([...known].some((w) => w.startsWith(german))) out.add(english);
  return out;
};

function questionOf(raw: string, slot: Slot, known: Set<string>): string | null {
  if (/[\r\n]/.test(raw.trim())) return null;
  const text = plain(raw);
  if (text.length > MAX_QUESTION || !/[.?]$/.test(text) || CLAIMS_SAID.test(text) || (slot.kind === "gap" && ASSUMES_DONE.test(text))) return null;
  return bringsIn(text, withLanguageNames(new Set([...known, ...lower(wordsOf(`${slot.quote} ${slot.summary}`))]))) ? null : text;
}

export function checkInterview(answer: InterviewAnswer, slots: Slot[], lines: LiveLine[], title: string | null): InterviewResult {
  const known = new Set(lower(wordsOf([title ?? "", ...lines.map((l) => l.text)].join(" "))));
  const asked = new Set<string>(); // a question already shown
  let rejected = 0;
  const items = slots.flatMap((slot): PrepQuestion[] => {
    const said = answer.items.find((a) => a.slot.trim() === slot.id);
    const question = said ? questionOf(said.question, slot, known) : null;
    if (!said || !question || asked.has(question.toLowerCase())) return [];
    asked.add(question.toLowerCase());

    const outline: OutlineLine[] = [];
    for (const p of said.outline) {
      const line = lines.find((l) => l.id === p.line.trim());
      if (!line || !quoteInText(p.quote, line.text) || outline.some((o) => o.id === line.id)) {
        rejected += 1;
        continue;
      }
      if (outline.length === MAX_POINTS) break;
      outline.push({ id: line.id, text: line.text, say: hintOf(p.say, line.text, `${slot.quote} ${slot.summary}`) }); // CR-117: a refused hint is null, the line stays
    }
    const { id, requirement, kind, status, quote, summary } = slot;
    return [{ id, requirement, kind, status, quote, summary, question, outline }];
  });
  return { items, asked: slots.length, dropped: slots.length - items.length, rejected };
}
