// CR-87: what of a gap plan may be shown. THE RULE: nothing may claim experience the CV does not show. Pure code.
//  - The closest line: the model names a CV line and copies words from it. The words must be in that line (no forgiveness for spelling), and what is shown is the CV's whole line, never the model's text.
//  - How to talk about it: code writes the stems ("I have not yet ...", "I plan to ..."); the model's words after a stem may not speak in the first person, may not use a word that implies something
//    was done before, and may not bring in a name or a number that is neither in the requirement nor in the CV.
//  - The project: it says what to do. Any word about the person's past drops it.
//  - CR-88, a length of time: no project can add years. Where a requirement asks for nothing else, code drops the model's project and sentences and writes its own; where it names a subject too,
//    they stay and the item is marked, so the page can say it.
//  - CR-88, the heading: the model's name for the requirement, in English, so that a German ad does not give a German heading. One that may not be shown leaves the check's own words.
// A part that fails is left out and counted. This is a set of rules, not a proof: it refuses some honest sentences, and the page labels all of it as advice.

import type { LiveLine } from "../live/pipeline";
import { quoteInText } from "../quoteInText";
import { asksForTime, type GapAnswer, type GapTarget } from "./gap";
import { SAY_CV, SAY_NO_LENGTH, SAY_NOT_YET, SAY_PLAN } from "./sayWording";

export type GapProject = NonNullable<GapAnswer["items"][number]["project"]>;
export type LeftOut = "closest" | "notYet" | "plan" | "project";
export type GapItem = GapTarget & { answered: boolean; closest: LiveLine | null; say: string[]; project: GapProject | null; leftOut: LeftOut[]; years?: "only" | "some" };

const MAX_FRAGMENT = 200;
const MAX_TITLE = 100;
const MAX_HEADING = 100;
const MAX_STEPS = 4;

const FIRST_PERSON = /\b(i|i'm|i've|i'd|i'll|me|my|mine|myself|we|we've|we're|our|ours)\b/i;
const FIRST_PERSON_US = /\bus\b/; // lower case only: "US" is a country

// words that say or imply that something has been done or is known already
const IMPLIES_PAST =
  /\b(already|previously|previous|before|having|although|though|but|however|despite|besides|since|because|than|as much as|as well as|continu\w*|keep\w*|further|deepen\w*|extend\w*|expand\w*|improv\w*|strengthen\w*|refresh\w*|brush\w*|sharpen\w*|(build|building|built) (up)?on|advanc\w*|again|back to|also|too|more|experienc\w*|knowledge|background|expertise|skills|last|current\w*|existing|familiar\w*|proficien\w*|expert\w*|years)\b/i;
// after "I have not yet": words that would turn it round, or that say part of it has been done
const IMPLIES_PART =
  /\b(not|never|without|no longer|stopped|quit|ceased|finished|mastered|perfected|in production|on the job|professionally|commercially|at work|at scale|(this|that) (scale|level)|fully|formally|deeply|extensively|in depth|regularly|daily|much|many|a lot|enough|alone|independently|end to end)\b/i;
// in the project: words about the person's past
const ABOUT_YOUR_PAST =
  /\b(already|previously|you've|you have|you know|you (used|built|worked|led|managed|created|wrote|did|ran|designed|made|learned|learnt|know)|your (experience|background|skills?|expertise|knowledge|previous|past|current|existing|work (at|with|on|in))|(as|like|since|because) you|(has|have) experience)\b/i;

export const plain = (s: string) => s.replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
export const wordsOf = (s: string) => s.match(/[\p{L}\p{N}+#]+/gu) ?? [];
export const firstPerson = (s: string) => FIRST_PERSON.test(s) || FIRST_PERSON_US.test(s);

// the model's words after a stem, tidied; null if they may not be shown
function fragment(raw: string, kind: "notYet" | "plan", known: Set<string>): string | null {
  if (/[\r\n]/.test(raw.trim())) return null;
  let text = plain(raw).replace(/\.+$/, "");
  if (/^\p{Lu}\p{Ll}/u.test(text)) text = text[0].toLowerCase() + text.slice(1); // it goes in the middle of a sentence
  if (text === "" || text.length > MAX_FRAGMENT || /[.!?;:]\s/.test(text)) return null;
  if (firstPerson(text) || IMPLIES_PAST.test(text) || (kind === "notYet" && IMPLIES_PART.test(text))) return null;
  const words = wordsOf(text);
  for (const [i, word] of words.entries()) {
    const length = /^[12]$/.test(word) && /^weeks?$/i.test(words[i + 1] ?? "");
    const name = /^\p{Lu}/u.test(word);
    const number = /\d/.test(word);
    if ((name || number) && !length && !known.has(word.toLowerCase())) return null;
  }
  return text;
}

// the requirement's name: not a sentence about the person, and no number the requirement does not have
function headingOf(raw: string, target: GapTarget): string | null {
  if (/[\r\n]/.test(raw.trim())) return null;
  const text = plain(raw).replace(/\.+$/, "");
  if (text === "" || text.length > MAX_HEADING || firstPerson(text) || /\b(you|your|already)\b/i.test(text)) return null;
  const known = new Set(wordsOf(`${target.quote} ${target.summary}`));
  return wordsOf(text).every((w) => !/\d/.test(w) || known.has(w)) ? text : null;
}

function projectMayBeShown(p: GapProject): boolean {
  if (p.steps.length === 0 || p.steps.length > MAX_STEPS) return false;
  const texts = [p.title, ...p.steps].map(plain);
  if (texts[0].length > MAX_TITLE) return false;
  return texts.every((t) => t !== "" && t.length <= MAX_FRAGMENT && !firstPerson(t) && !ABOUT_YOUR_PAST.test(t));
}

export function checkGapPlan(answer: GapAnswer, targets: GapTarget[], lines: LiveLine[]): { items: GapItem[]; rejected: number } {
  const items = targets.map((target): GapItem => {
    const said = answer.items.find((a) => a.requirement.trim() === target.id);
    if (!said) return { ...target, answered: false, closest: null, say: [], project: null, leftOut: [] };
    const leftOut: LeftOut[] = [];

    let closest: LiveLine | null = null;
    if (said.closest) {
      const line = lines.find((l) => l.id === said.closest!.line.trim());
      if (line && quoteInText(said.closest.quote, line.text)) closest = { id: line.id, text: line.text };
      else leftOut.push("closest");
    }

    const known = new Set(wordsOf([target.quote, target.summary, ...lines.map((l) => l.text)].join(" ")).map((w) => w.toLowerCase()));
    const shown = { ...target, summary: headingOf(said.heading, target) ?? target.summary };
    const years = asksForTime(target);
    const say = closest ? [SAY_CV(closest.text)] : [];
    if (years === "only") return { ...shown, answered: true, closest, say: [...say, SAY_NO_LENGTH], project: null, leftOut, years };
    const notYet = fragment(said.notYet, "notYet", known);
    if (notYet) say.push(SAY_NOT_YET(notYet));
    else leftOut.push("notYet");
    const plan = fragment(said.plan, "plan", known);
    if (plan) say.push(SAY_PLAN(plan));
    else leftOut.push("plan");

    const project = said.project && projectMayBeShown(said.project) ? said.project : null;
    if (said.project && !project) leftOut.push("project");
    return { ...shown, answered: true, closest, say, project, leftOut, ...(years ? { years } : {}) };
  });
  return { items, rejected: items.reduce((n, i) => n + i.leftOut.length, 0) };
}
