import type { PackAnswer, PackGap, PackPoint, PackRequest } from "../schemas/pack";
import { newClaim, newDateOrNumber, newSkill } from "./bulletCheck";
import { PACK_COUNTS } from "./packLimits";
import { hasRealWord } from "./quoteMatch";
import { foldText } from "./text";
import type { Skill } from "./types";

// CR-32 (docs/PLAN-INTERVIEW-PACK.md section 5): the checks P1 to P8 of an interview pack. Pure code: no AI, no network, nothing from app/ or lib/ai.
// The AI only writes words; this decides what may be shown. A failing item is DROPPED with its reason, never repaired, and nothing is asked again.
//
//  P1  a cited line is one that was sent, and the quote (with a real word) stands in it, case and accents aside.
//  P2  every number or date in a text stands in a sent CV line or in the ad's words sent (the bullets' rules R3 and R4).
//  P3  a skill of our list is named only if the CV lines or the ad's words name it (R5).
//  P4  no new name. An English ad: a capitalised word inside a sentence (or a word with a capital after its first letter) that is nowhere in the
//      material and not on the short allowed list. A German ad: only a name with a company form, since German writes every noun with a capital.
//      The company form is checked in both.
//  P5  in a point and in "why me", a word that claims a role or a result (R7's list) stands in the cited line.
//  P6  a gap names a must-have that was sent and is not met (missing or partly), once; a cited line passes P1.
//  P7  a question keeps at least one point that passed.
//  P8  no more than 10 questions, 3 points a question, 8 gaps, 3 questions for the employer, 5 "why me" points.
// STATED LIMITS: P4 does not see a new name that opens a sentence, nor in a German pack a name without a company form; no rule here proves that a text
// is not stretched beyond its line, or that a gap's advice does not suggest the person has the thing. The person reads each point beside its line.

export type PackReason = "empty" | "bad-citation" | "new-number" | "new-skill" | "new-name" | "new-claim" | "not-a-gap" | "repeated-gap" | "no-point" | "over-count";
export type PackDrop = { part: "question" | "point" | "gap" | "ask" | "whyMe"; reason: PackReason };

// ---- the language of the ad (for P4) ----------------------------------------------------------------------------------------------------------
const set = (s: string) => new Set(s.split(" "));
const GERMAN = set("und der die das mit fur sie ist von ein eine einen oder im zu den du dein deine kenntnisse erfahrung sind auf hast bist wir dem des");
const ENGLISH = set("and the of with to you a is for or are your an on we our have be as at experience knowledge");

// Which of the two tested languages some texts read as, by counting small words of each (also the eval's aid for "is the pack in the ad's language").
export function looksGerman(texts: string[]): boolean {
  const words = foldText(texts.join(" ")).match(/\p{L}+/gu) ?? [];
  return words.filter((w) => GERMAN.has(w)).length > words.filter((w) => ENGLISH.has(w)).length;
}

export const isGermanAd = (request: PackRequest): boolean => looksGerman([request.title, ...request.requirements.map((r) => r.text)]);

// ---- P4 -----------------------------------------------------------------------------------------------------------------------------------------
const ALLOWED_NAMES = set("i i'm i'd i've i'll cv ok kpi kpis it hr");
const WORD = /\p{L}[\p{L}\p{N}]*(?:['’]\p{L}+)*/gu;
const plain = (w: string) => foldText(w).replace(/['’]s$/, "");
const opensSentence = (before: string) => /(^|[.!?:;]|["“„‘(]|\n)\s*$/.test(before);
const COMPANY_FORM = /(\p{Lu}[\p{L}\p{N}&.-]*)\s+(GmbH|AG|KG|Ltd|Inc|SE)(?![\p{L}\p{N}])/gu;

function hasNewName(text: string, sources: string[], german: boolean): boolean {
  const folded = foldText(sources.join("\n"));
  for (const m of text.matchAll(COMPANY_FORM)) if (!folded.includes(foldText(`${m[1]} ${m[2]}`))) return true;
  if (german) return false;
  const known = new Set((folded.match(WORD) ?? []).map(plain));
  for (const m of text.matchAll(WORD)) {
    const word = m[0];
    const innerCapital = /\p{Lu}/u.test(word.slice(1));
    const inside = /^\p{Lu}/u.test(word) && !opensSentence(text.slice(0, m.index));
    if (!innerCapital && !inside) continue;
    const key = plain(word);
    if (ALLOWED_NAMES.has(key) || known.has(key) || known.has(`${key}s`) || known.has(key.replace(/s$/, ""))) continue;
    return true;
  }
  return false;
}

// ---- the check ----------------------------------------------------------------------------------------------------------------------------------
export function packIsEmpty(pack: PackAnswer): boolean {
  return pack.questions.length + pack.gaps.length + pack.ask.length + pack.whyMe.length === 0;
}

export function checkPack(answer: PackAnswer, request: PackRequest, vocabulary: Skill[]): { pack: PackAnswer; dropped: PackDrop[] } {
  const cvLines = request.lines.map((l) => l.text);
  const sources = [...cvLines, request.title, request.company, ...request.requirements.map((r) => r.text)];
  const german = isGermanAd(request);
  const dropped: PackDrop[] = [];

  // P2, P3 and P4 on one text.
  const textReason = (text: string): PackReason | null => {
    if (text.trim() === "") return "empty";
    if (newDateOrNumber(text, sources)) return "new-number";
    if (newSkill(text, sources, vocabulary)) return "new-skill";
    return hasNewName(text, sources, german) ? "new-name" : null;
  };
  const lineText = (n: number) => request.lines.find((l) => l.n === n)?.text;
  // P1.
  const cites = (line: number, quote: string) => {
    const text = lineText(line);
    return text !== undefined && hasRealWord(quote) && squeeze(text).includes(squeeze(quote));
  };
  const pointReason = (p: PackPoint): PackReason | null => {
    if (p.text.trim() === "") return "empty";
    if (!cites(p.line, p.quote)) return "bad-citation";
    return textReason(p.text) ?? (newClaim(p.text, [lineText(p.line) as string]) ? "new-claim" : null);
  };

  // Keeps the first `max` items that pass; every other one is dropped with its reason.
  const keep = <T,>(items: T[], part: PackDrop["part"], max: number, reasonFor: (item: T) => PackReason | null): T[] => {
    const kept: T[] = [];
    for (const item of items) {
      const reason = reasonFor(item) ?? (kept.length >= max ? "over-count" : null);
      if (reason === null) kept.push(item);
      else dropped.push({ part, reason });
    }
    return kept;
  };

  const questions: PackAnswer["questions"] = [];
  for (const q of answer.questions) {
    const reason = textReason(q.question);
    if (reason !== null) {
      dropped.push({ part: "question", reason });
      continue;
    }
    const points = keep(q.points, "point", PACK_COUNTS.pointsMax, pointReason);
    if (points.length === 0) dropped.push({ part: "question", reason: "no-point" });
    else if (questions.length >= PACK_COUNTS.questionsMax) dropped.push({ part: "question", reason: "over-count" });
    else questions.push({ question: q.question, points });
  }

  const missing = new Set(request.requirements.filter((r) => r.importance === "must" && (r.result === "missing" || r.result === "partly")).map((r) => r.id));
  const advised = new Set<number>();
  const gapReason = (g: PackGap): PackReason | null => {
    if (!missing.has(g.requirement)) return "not-a-gap";
    if (advised.has(g.requirement)) return "repeated-gap";
    if (g.advice.trim() === "") return "empty";
    if ((g.line !== null || g.quote !== null) && (g.line === null || g.quote === null || !cites(g.line, g.quote))) return "bad-citation";
    return textReason(g.advice);
  };
  const gaps = keep(answer.gaps, "gap", PACK_COUNTS.gapsMax, (g) => {
    const reason = gapReason(g);
    if (reason === null) advised.add(g.requirement);
    return reason;
  });

  const ask = keep(answer.ask, "ask", PACK_COUNTS.ask, textReason);
  const whyMe = keep(answer.whyMe, "whyMe", PACK_COUNTS.whyMax, pointReason);

  return { pack: { questions, gaps, ask, whyMe }, dropped };
}

// Case, accents, runs of space and the kind of quotation mark aside.
function squeeze(t: string): string {
  return foldText(t).replace(/"/g, "'");
}
