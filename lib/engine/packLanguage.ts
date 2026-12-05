import { foldText } from "./text";

// CR-33 (after the first eval, where three English ads got a German pack): the language of a pack, and for German the form of address, are decided by CODE
// from the requirement lines sent, not by the model. Only the two tested languages, English and German. Pure code: no AI, no network.

export type PackLanguage = "en" | "de";
export type PackAddress = "du" | "Sie";

const set = (s: string) => new Set(s.split(" "));
// small words, folded (no accents); "in", "war", "was" and "man" stand in both languages and count for neither
const WORDS: Record<PackLanguage, Set<string>> = {
  de: set(
    "und der die das den dem des ein eine einen einem einer mit fur ist sind von zu zum zur im auf bei als nicht auch sich es dass wenn oder wie wer wo warum welche welchen welches " +
      "kannst konnen haben habe hast bist wurde wurden du dich dir dein deine deinem deinen deiner sie ich wir ihr ihre ihrem ihren ihrer ihnen kenntnisse erfahrung",
  ),
  en: set("the and of with to you a an is are for or your we our have has be as at how what which why when where who can could would will do does did describe tell this that it from by if my me i about not experience knowledge"),
};

// What stands in quotation marks is somebody's words (a CV line), not the writer's.
export const unquoted = (text: string) => text.replace(/"[^"]*"|„[^“”]*[“”]|“[^”]*”|«[^»]*»/g, " ");

export function wordsOfLanguage(text: string, language: PackLanguage): string[] {
  return (foldText(unquoted(text)).match(/\p{L}+/gu) ?? []).filter((w) => WORDS[language].has(w));
}

// What one text reads as; null when its small words do not tell (none, or as many of each).
export function readsAs(text: string): PackLanguage | null {
  const de = wordsOfLanguage(text, "de").length;
  const en = wordsOfLanguage(text, "en").length;
  return de === en ? null : de > en ? "de" : "en";
}

const DU = /(?<!\p{L})(?:du|dich|dir|dein(?:e|em|en|er|es)?)(?!\p{L})/giu;
const SIE = /(?<!\p{L})(?:Sie|Ihnen|Ihr(?:e|em|en|er|es)?)(?!\p{L})/gu; // with the capital: a small "sie" means "she" or "they"

// The voice of an ad. German when its German small words outnumber the English ones; with neither, when a line holds an umlaut or ß. For German, "du" when
// du, dich, dir and dein outnumber Sie, Ihnen and Ihr; else "Sie", the usual form of a German ad that addresses nobody.
export function voiceOf(lines: string[]): { language: PackLanguage; address: PackAddress | null } {
  const all = lines.join("\n");
  const de = wordsOfLanguage(all, "de").length;
  const en = wordsOfLanguage(all, "en").length;
  const language: PackLanguage = de > en || (de === 0 && en === 0 && /[äöüÄÖÜß]/.test(all)) ? "de" : "en";
  if (language === "en") return { language, address: null };
  return { language, address: (all.match(DU)?.length ?? 0) > (all.match(SIE)?.length ?? 0) ? "du" : "Sie" };
}

// CR-34 (check P11): the word that addresses the person in the OTHER form than the one asked, or null. With "du" asked: Sie, Ihnen or Ihr with the capital
// INSIDE a sentence (one that opens a sentence can mean "she" or "they", and does not count). With "Sie" asked: du, dich, dir or dein anywhere. Words in
// quotation marks do not count.
const opensSentence = (before: string) => /(^|[.!?:;(]|\n)\s*$/.test(before);

export function otherAddress(text: string, asked: PackAddress): string | null {
  const own = unquoted(text);
  if (asked === "Sie") return own.match(DU)?.[0] ?? null;
  for (const m of own.matchAll(SIE)) if (!opensSentence(own.slice(0, m.index))) return m[0];
  return null;
}
