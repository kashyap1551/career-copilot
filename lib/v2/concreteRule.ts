import { findNewSkill } from "../engine/bulletCheck";
import { skills } from "../vocab";

// CR-68 B5: does a requirement name something a CV would show or not show: a skill or tool, a language, a document, a number? "Excellent digital literacy" names none, so when the AI cannot tell, code must
// not turn that into "missing" (lib/v2/cantTellRule.ts). Pure: no AI, no network. The skill list is the app's vocabulary (lib/vocab), without the entries that are a manner of working rather than a thing to
// look for. Written after one live result, so it is not measured: a word it misses keeps the AI's own "can't tell", which claims nothing about the person.

export const VAGUE_REASON = "Too general to check against your CV: it names no skill, tool, language or document."; // APPROVED by the owner 2026-12-09 (docs/v2/DRAFT-SENTENCES.md, L25)

const MANNERS = new Set([
  "Communication", "Executive communication", "Cross-functional collaboration", "Facilitation", "Presentation skills", "Time management", "Prioritisation", "Problem solving",
  "Analytical thinking", "Systems thinking", "Teamwork", "Relationship management",
]);
const THINGS = skills.filter((s) => !MANNERS.has(s.name));

const LANGUAGES =
  /\b(english|german|french|spanish|italian|dutch|portuguese|polish|turkish|arabic|russian|mandarin|chinese|japanese|korean|hindi|kannada|tamil|swedish|norwegian|danish|czech|greek|malay)\b|\b(deutsch|englisch|französisch|spanisch|italienisch|niederländisch|polnisch|türkisch|arabisch|russisch|chinesisch|japanisch)/i;
const DOCUMENTS =
  /\b(degree|diploma|certificat\w*|certified|licen[cs]ed?|permit|visa|bachelor|master['’]?s|phd|doctorate|apprenticeship|portfolio|a[- ]levels?|gcse)\b|abschluss|ausbildung|studium|führerschein|zertifikat|zeugnis|approbation/i;
const NUMBERS = /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty)\b/i;
// a short form in capitals (SAP, CRM), or a name written the way products are (PowerPoint, C++, .NET). "IT" is a department, not a thing to look for.
const NAMES = /(?<![\p{L}\p{N}])(?!IT(?![\p{L}\p{N}]))\p{Lu}[\p{Lu}\p{N}]+(?![\p{Ll}])|C\+\+|C#|\.NET\b|\p{Ll}\p{Lu}/u;

export function namesSomethingConcrete(quote: string): boolean {
  return LANGUAGES.test(quote) || DOCUMENTS.test(quote) || NUMBERS.test(quote) || NAMES.test(quote) || findNewSkill(quote, [], THINGS) !== null;
}
