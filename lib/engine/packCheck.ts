import type { PackAnswer, PackGap, PackPoint, PackRequest } from "../schemas/pack";
import { findNewClaim, findNewDateOrNumber, findNewSkill } from "./bulletCheck";
import { otherAddress, readsAs, wordsOfLanguage } from "./packLanguage";
import { PACK_COUNTS } from "./packLimits";
import { findPraise } from "./packPraise";
import { packGuardedSkills } from "./packSkills";
import { hasRealWord } from "./quoteMatch";
import { foldText } from "./text";
import type { Skill } from "./types";

// CR-32 to CR-38 (docs/PLAN-INTERVIEW-PACK.md sections 5, 13, 14 and 17): the checks P1 to P12 of an interview pack. Pure code: no AI, no network,
// nothing from app/ or lib/ai. The AI only writes words; this decides what may be shown. A failing item is DROPPED with its reason, never repaired, and
// nothing is asked again.
//
//  P1  a cited line is one that was sent, and the quote (with a real word) stands in it, case and accents aside.
//  P2  every number or date in a text stands in a sent CV line or in the ad's words sent (the bullets' rules R3 and R4). "line N" and "Zeile N" with N a
//      sent line number are not counted (CR-33).
//  P3  a HARD skill (a tool, product, programming language, certificate or licence, named method: lib/engine/packSkills.ts) is named only if the CV lines
//      or the ad's words name it. General activity words that are also on our skill list may be said (CR-34).
//  P4  no new name. An English pack: a capitalised word inside a sentence (or a word with a capital after its first letter) that is nowhere in the
//      material and not on the short allowed list. A German pack: only a name with a company form, since German writes every noun with a capital.
//      The company form is checked in both.
//  P5  in a point and in "why me", a word that claims a role or a result (R7's list) stands in the cited line.
//  P6  a gap names a must-have that was sent and is not met (missing or partly), once; a cited line passes P1.
//  P7  a question keeps at least one point that passed.
//  P8  no more than 10 questions, 3 points a question, 8 gaps, 3 questions for the employer, 5 "why me" points.
//  P9  (CR-33) an item whose own words read as the other language is dropped. A text whose small words do not tell passes.
//  P10 (CR-33) a question drawn from a requirement marked missing may have no points: its topic belongs in the gaps. It is kept without an outline; a point
//      under it drops the question. A question drawn from a number that was not sent is dropped. P7 does not ask a point of a question drawn from a missing
//      requirement.
//  P11 (CR-34) in a German pack, an item that addresses the person in the other form than the one asked is dropped (lib/engine/packLanguage.ts
//      otherAddress). Questions, points, advice and "why me" address the person; a question for the employer speaks to the employer and is not looked at.
//  P12 (CR-38) a point, an advice or a "why me" that uses a praise or trait word of the fixed list (lib/engine/packPraise.ts) is dropped, unless the word
//      stands on the CV line it cites or in the ad's words sent. Questions are not looked at.
// STATED LIMITS: P11 does not see a formal address that stands only at the start of a sentence ("Sie haben ..."); P3 knows the hard skills of our list and
// a few more, no others; P4 does not see a new name that opens a sentence, nor in a German pack a name without a company form; P9 reads small words only; P10
// rests on the number the model gives the question; P12 knows the words of its list, no others; no rule here proves that a text is not stretched beyond its line, or that a gap's advice does not
// suggest the person has the thing. The person reads each point beside its line.

export type PackReason =
  | "empty" | "bad-citation" | "wrong-language" | "wrong-address" | "new-number" | "new-skill" | "new-name" | "new-claim"
  | "praise" | "points-for-missing" | "unknown-requirement" | "not-a-gap" | "repeated-gap" | "no-point" | "over-count";
export type PackDrop = { part: "question" | "point" | "gap" | "ask" | "whyMe"; reason: PackReason };
// For the eval's review sheet: what caused the drop (a word, a number, a requirement). Never sent to the page.
export type PackDropDetail = PackDrop & { cause: string };

type Fault = { reason: PackReason; cause: string };

// ---- P4 -----------------------------------------------------------------------------------------------------------------------------------------
const ALLOWED_NAMES = new Set("i i'm i'd i've i'll cv ok kpi kpis it hr".split(" "));
const WORD = /\p{L}[\p{L}\p{N}]*(?:['’]\p{L}+)*/gu;
const plain = (w: string) => foldText(w).replace(/['’]s$/, "");
const opensSentence = (before: string) => /(^|[.!?:;]|["“„‘(]|\n)\s*$/.test(before);
const COMPANY_FORM = /(\p{Lu}[\p{L}\p{N}&.-]*)\s+(GmbH|AG|KG|Ltd|Inc|SE)(?![\p{L}\p{N}])/gu;

function findNewName(text: string, sources: string[], german: boolean): string | null {
  const folded = foldText(sources.join("\n"));
  for (const m of text.matchAll(COMPANY_FORM)) if (!folded.includes(foldText(`${m[1]} ${m[2]}`))) return `${m[1]} ${m[2]}`;
  if (german) return null;
  const known = new Set((folded.match(WORD) ?? []).map(plain));
  for (const m of text.matchAll(WORD)) {
    const word = m[0];
    const innerCapital = /\p{Lu}/u.test(word.slice(1));
    const inside = /^\p{Lu}/u.test(word) && !opensSentence(text.slice(0, m.index));
    if (!innerCapital && !inside) continue;
    const key = plain(word);
    if (ALLOWED_NAMES.has(key) || known.has(key) || known.has(`${key}s`) || known.has(key.replace(/s$/, ""))) continue;
    return word;
  }
  return null;
}

// ---- the check ----------------------------------------------------------------------------------------------------------------------------------
export function packIsEmpty(pack: PackAnswer): boolean {
  return pack.questions.length + pack.gaps.length + pack.ask.length + pack.whyMe.length === 0;
}

export function checkPackDetailed(answer: PackAnswer, request: PackRequest, vocabulary: Skill[]): { pack: PackAnswer; dropped: PackDropDetail[] } {
  const cvLines = request.lines.map((l) => l.text);
  const adWords = [request.title, request.company, ...request.requirements.map((r) => r.text)];
  const sources = [...cvLines, ...adWords];
  const sent = new Set(request.lines.map((l) => l.n));
  const guarded = packGuardedSkills(vocabulary);
  const dropped: PackDropDetail[] = [];

  // P9, P11 (only for a text that addresses the person), then P2, P3 and P4 on one text.
  const textFault = (text: string, toThePerson = true): Fault | null => {
    if (text.trim() === "") return { reason: "empty", cause: "empty text" };
    const reads = readsAs(text);
    if (reads !== null && reads !== request.language) return { reason: "wrong-language", cause: wordsOfLanguage(text, reads).join(", ") };
    const address = toThePerson && request.address !== null ? otherAddress(text, request.address) : null;
    if (address !== null) return { reason: "wrong-address", cause: address };
    // "line 3" and "Zeile 3" point at a sent line: that number says nothing new
    const rest = text.replace(/(?<!\p{L})(?:line|zeile)\s+(\d+)(?!\d)/giu, (all, n) => (sent.has(Number(n)) ? " " : all));
    const number = findNewDateOrNumber(rest, sources);
    if (number !== null) return { reason: "new-number", cause: number };
    const skill = findNewSkill(rest, sources, guarded);
    if (skill !== null) return { reason: "new-skill", cause: skill };
    const name = findNewName(rest, sources, request.language === "de");
    return name === null ? null : { reason: "new-name", cause: name };
  };
  const lineText = (n: number) => request.lines.find((l) => l.n === n)?.text;
  // P1.
  const cites = (line: number, quote: string) => {
    const text = lineText(line);
    return text !== undefined && hasRealWord(quote) && squeeze(text).includes(squeeze(quote));
  };
  const citation = (line: number | null, quote: string | null): Fault => ({ reason: "bad-citation", cause: `line ${line}: "${quote}"` });
  // P12: against the cited line (when there is one) and the ad's words, never the other CV lines.
  const praiseFault = (text: string, line: number | null): Fault | null => {
    const word = findPraise(text, [...(line === null ? [] : [lineText(line) as string]), ...adWords]);
    return word === null ? null : { reason: "praise", cause: word };
  };
  const pointFault = (p: PackPoint): Fault | null => {
    if (p.text.trim() === "") return { reason: "empty", cause: "empty text" };
    if (!cites(p.line, p.quote)) return citation(p.line, p.quote);
    const fault = textFault(p.text);
    if (fault) return fault;
    const claim = findNewClaim(p.text, [lineText(p.line) as string]);
    return claim === null ? praiseFault(p.text, p.line) : { reason: "new-claim", cause: claim };
  };

  const over = (max: number): Fault => ({ reason: "over-count", cause: `past the first ${max}` });
  // Keeps the first `max` items that pass; every other one is dropped with its reason.
  const keep = <T,>(items: T[], part: PackDrop["part"], max: number, faultOf: (item: T) => Fault | null): T[] => {
    const kept: T[] = [];
    for (const item of items) {
      const fault = faultOf(item) ?? (kept.length >= max ? over(max) : null);
      if (fault === null) kept.push(item);
      else dropped.push({ part, ...fault });
    }
    return kept;
  };

  const questions: PackAnswer["questions"] = [];
  for (const q of answer.questions) {
    const drop = (fault: Fault) => void dropped.push({ part: "question", ...fault });
    const fault = textFault(q.question);
    if (fault) {
      drop(fault);
      continue;
    }
    const about = q.requirement === null ? null : request.requirements.find((r) => r.id === q.requirement);
    if (about === undefined) {
      drop({ reason: "unknown-requirement", cause: `requirement ${q.requirement}` });
      continue;
    }
    const missing = about?.result === "missing";
    if (missing && q.points.length > 0) {
      drop({ reason: "points-for-missing", cause: `requirement ${q.requirement}` });
      continue;
    }
    const points = keep(q.points, "point", PACK_COUNTS.pointsMax, pointFault);
    if (points.length === 0 && !missing) drop({ reason: "no-point", cause: `none of its ${q.points.length} points passed` });
    else if (questions.length >= PACK_COUNTS.questionsMax) drop(over(PACK_COUNTS.questionsMax));
    else questions.push({ question: q.question, requirement: q.requirement, points });
  }

  const gapWanted = new Set(request.requirements.filter((r) => r.importance === "must" && (r.result === "missing" || r.result === "partly")).map((r) => r.id));
  const advised = new Set<number>();
  const gapFault = (g: PackGap): Fault | null => {
    const cause = `requirement ${g.requirement}`;
    if (!gapWanted.has(g.requirement)) return { reason: "not-a-gap", cause };
    if (advised.has(g.requirement)) return { reason: "repeated-gap", cause };
    if (g.advice.trim() === "") return { reason: "empty", cause: "empty text" };
    if ((g.line !== null || g.quote !== null) && (g.line === null || g.quote === null || !cites(g.line, g.quote))) return citation(g.line, g.quote);
    return textFault(g.advice) ?? praiseFault(g.advice, g.line);
  };
  const gaps = keep(answer.gaps, "gap", PACK_COUNTS.gapsMax, (g) => {
    const fault = gapFault(g);
    if (fault === null) advised.add(g.requirement);
    return fault;
  });

  const ask = keep(answer.ask, "ask", PACK_COUNTS.ask, (text) => textFault(text, false)); // a question for the employer: no P11
  const whyMe = keep(answer.whyMe, "whyMe", PACK_COUNTS.whyMax, pointFault);

  return { pack: { questions, gaps, ask, whyMe }, dropped };
}

// What the route and the page use: the same, without the causes.
export function checkPack(answer: PackAnswer, request: PackRequest, vocabulary: Skill[]): { pack: PackAnswer; dropped: PackDrop[] } {
  const { pack, dropped } = checkPackDetailed(answer, request, vocabulary);
  return { pack, dropped: dropped.map(({ part, reason }) => ({ part, reason })) };
}

// Case, accents, runs of space and the kind of quotation mark aside.
function squeeze(t: string): string {
  return foldText(t).replace(/"/g, "'");
}
