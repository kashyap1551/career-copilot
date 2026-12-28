// CR-149: "What decides first": the conditions of an ad that can end an application before the rest is read. Found by plain code, with word lists in English and German, in the ad's own sentences and the
// requirement rows. No AI, no network. It only READS: no row, count or level changes. A word list, not understanding: a false alarm is worse than a miss, so each list is narrow.

import { hasSpan, isWorkHeading, partsOf } from "../cvJobs";

export type Kind = "permit" | "language" | "enrolment" | "licence" | "degree" | "years" | "office" | "tool";
export type Strict = "must" | "unsaid" | "nice";
export type Condition = { kind: Kind; strict: Strict; quote: string };

const ORDER: Kind[] = ["permit", "language", "enrolment", "licence", "degree", "years", "office", "tool"];

// ---- the ad as sentences, each with what the heading above it says ------------------------------------------------------------------------------------

type Part = "must" | "nice" | "offer" | "other";
const HEADINGS: [Part, RegExp][] = [
  ["must", /^(requirements?|what we ask|what you must bring|you must have|das setzen wir voraus|zwingende anforderungen|das brauchst du|das brauchen sie|das ist unbedingt erforderlich|zwingende voraussetzungen|essential|essentials|must[- ]?haves?|what you(?:'ll| will)? need|minimum (?:requirements|qualifications)|required(?: qualifications| skills)?|voraussetzungen|anforderungen|das musst du mitbringen|das bringst du unbedingt mit|was du mitbringen musst|zwingend(?: erforderlich)?|unsere anforderungen|anforderungsprofil|ihr anforderungsprofil)$/iu],
  ["nice", /^(nice[- ]to[- ]haves?|desirable|bonus(?: points)?|preferred(?: qualifications| skills)?|von vorteil|wünschenswert|das wäre (?:schön|toll|super)|plus(?:punkte)?|idealerweise|it'?s a plus(?: if)?|even better(?: if)?|schön wäre(?: außerdem)?|das wäre außerdem schön|pluspunkte|darüber freuen wir uns|schön, aber kein muss)$/iu],
  ["offer", /^(what we offer|we offer|our offer|benefits|perks|what'?s in it for you|wir bieten(?: dir| ihnen)?|das bieten wir(?: dir| ihnen)?|deine vorteile|ihre vorteile|unser angebot|unsere leistungen|darauf kannst du dich freuen|das bekommst du|was wir dir bieten|extras|bei uns gibt'?s|bei uns gibt es)$/iu],
  ["other", /^(your profile|dein profil|ihr profil|about you|what you(?:'ll)? bring|qualifications|skills|who you are|das bringst du mit|was du mitbringst|what you(?:'ll| will) do|your tasks|tasks|responsibilities|deine aufgaben|ihre aufgaben|aufgaben|about us|über uns|the role|good to know|gut zu wissen)$/iu],
];
export const headingOf = (line: string): Part | null => {
  const bare = line.replace(/[:\s]+$/u, "").trim();
  return HEADINGS.find(([, re]) => re.test(bare))?.[0] ?? null;
};

const MARK = /^\s*(?:[-•·▪◦‣*–—]|\d{1,2}[.)])\s+/u;
// a long line is cut at its sentences; "e.g." and "z. B." end none
const sentencesOf = (line: string) => line.split(/(?<=[^.\s]{2}[.!?])\s+(?=\p{Lu})/u).map((s) => s.trim()).filter(Boolean);

type Sentence = { text: string; part: Part };
function sentences(ad: string): Sentence[] {
  let part: Part = "other";
  const out: Sentence[] = [];
  for (const raw of ad.split(/\r?\n/u)) {
    const line = raw.replace(MARK, "").trim();
    if (!line) continue;
    const heading = headingOf(line);
    if (heading) {
      part = heading;
      continue;
    }
    for (const text of sentencesOf(line)) out.push({ text, part });
  }
  return out;
}

// ---- what the employer says of itself or offers is no condition ---------------------------------------------------------------------------------------

const OFFERED = /^(?:we offer|we pay|we provide|we will|we'll|we have|we've|we are (?:a|an|the|one|proud)\b|we're (?:a|an|the|proud)\b|our (?:company|team|business|firm)\b|our (?:founder|owner|director)s?\b|unser(?:e)? (?:gründer\p{L}*|chef\p{L}*|inhaber\p{L}*)|wir bieten|wir stellen|wir übernehmen|wir zahlen|wir bezahlen|wir unterstützen|wir sind (?:ein|eine|der|die|das)\b|unser(?:e)? (?:unternehmen|firma|kita|team)\b|seit \d|since \d|founded|gegründet|what we offer|benefits\b|perks\b|deine vorteile|ihre vorteile|extras\b|you(?:'ll| will)? get\b|dafür bekommst du|du bekommst|das bekommst du)/iu;
// a perk said anywhere in a sentence
const PERK = /(?<![\p{L}])(?:zuschuss|obstkorb|jobrad|tankgutschein\p{L}*|mitarbeiterrabatt|kostenlose?[nmrs]?|fully funded|full funding|funding for|funded|fees paid|paid for by|free (?:meals|lunch|coffee|parking|food)|sponsorship is (?:available|offered)|mentoring (?:from|by)|paid (?:\p{L}+ ){0,3}course|we (?:can |will )?sponsor)(?![\p{L}])/iu;
const NOT_NEEDED = /(?<![\p{L}])(?:(?:einen? |kein(?:e|en)? )?[\p{L}-]+ brauch(?:st|t|en) (?:du|sie|ihr) (?:nicht|keine?n?)|not (?:required|necessary|needed|essential)|no (?:[\p{L}'-]+ ){0,3}(?:required|needed|necessary)|(?:do|does) not need|don'?t need|kein(?:e|en|er)? (?:[\p{L}-]+ ){0,3}(?:nötig|erforderlich|notwendig)|nicht (?:erforderlich|nötig|notwendig|zwingend)|keine vorkenntnisse|(?:is|are)(?:n't| not) (?:really |strictly |actually )?(?:required|necessary|needed|essential)|brauch(?:st|en|t)? (?:du|sie|ihr)? ?(?:nicht|kein(?:e|en)?))(?![\p{L}])/iu;

// ---- how strict: the ad's own words -------------------------------------------------------------------------------------------------------------------

const NICE = /(?<![\p{L}])(?:a plus|ein plus|lovely extra|nice extra|counts in your favou?r|freuen wir uns, wenn|is a bonus|as a bonus|bonus|nice to have|desirable|preferred|preferably|advantage(?:ous)?|ideally|helpful|would be (?:great|nice|good)|von vorteil|wünschenswert|idealerweise|gerne gesehen|not a must|kein muss)(?![\p{L}])/iu;
const MUST = /(?<![\p{L}])(?:required|requirement|essential|must|mandatory|necessary|you need|you'll need|needed|brauchst|brauchen|benötigst|benötigen|at least|a minimum of|minimum|zwingend|erforderlich|voraussetzung|vorausgesetzt|nötig|applicants need|only consider|we ask for|have to|verbindlich|setz(?:en|t) (?:\p{L}+ )?voraus|geht es (?:bei uns )?(?:leider )?nicht|ohne [^.]{0,160}?nicht berücksichtigen|unverzichtbar|unbedingt|notwendig|vorgeschrieben|musst|mindestens)(?![\p{L}])/iu;
// "fließend Deutsch, gutes Englisch ist ein Plus": a later clause that is about its own thing keeps its "a plus" to itself
const OWN_CLAUSE = /^(?:ideally|idealerweise|preferably|bevorzugt) (?:in|im)(?![\p{L}])/iu;
function saidOf(text: string, kind: Kind): string {
  const clauses = text.split(/[,;]\s+| sowie /u);
  const at = clauses.findIndex((c) => TESTS[kind](c));
  if (at < 0 || clauses.slice(0, at + 1).some((c) => NICE.test(c))) return text;
  const later = clauses.slice(at + 1).filter((c) => NICE.test(c));
  const own = later.length > 0 && later.every((c) => OWN_CLAUSE.test(c) || Object.values(TESTS).some((test) => test(c)));
  return own ? clauses.slice(0, at + 1).join(", ") : text;
}
const strictOf = (s: Sentence, kind: Kind): Strict => {
  const said = saidOf(s.text, kind);
  return NICE.test(said) || s.part === "nice" ? "nice" : MUST.test(said) || s.part === "must" ? "must" : "unsaid";
};

// ---- the kinds ----------------------------------------------------------------------------------------------------------------------------------------

export const LANGUAGES: [string, string][] = [
  ["english", "englisch"], ["german", "deutsch"], ["french", "französisch"], ["spanish", "spanisch"], ["italian", "italienisch"], ["dutch", "niederländisch"],
  ["polish", "polnisch"], ["turkish", "türkisch"], ["portuguese", "portugiesisch"], ["arabic", "arabisch"], ["chinese", "chinesisch"], ["mandarin", "mandarin"], ["romanian", "rumänisch"], ["russian", "russisch"], ["ukrainian", "ukrainisch"], ["welsh", "walisisch"], ["greek", "griechisch"], ["swedish", "schwedisch"], ["danish", "dänisch"], ["japanese", "japanisch"], ["hindi", "hindi"],
];
const L = String.raw`(?:${LANGUAGES.flat().join("|")})`;
const LEVEL = String.raw`(?:fluent|native(?:[- ]level)?|business(?:[- ]level| fluent)?|proficient|proficiency in|very good|good|excellent|strong|solid|basic|conversational|a2|b1|b2|c1|c2|fließende[smnr]?|fließend|some spoken|conversational|sichere[smnr]?|verhandlungssichere[smnr]?|verhandlungssicher|sehr gute?[smnr]?|gute?[smnr]?|grundlegende[smnr]?)`;
const NOT_A_SPEAKER = String.raw`(?!\s+(?:law|market|clients|customers|history|literature|culture|tax|recht|markt|kunden|companies|company|team lead|public))`;
const LANGUAGE = [
  new RegExp(String.raw`(?<![\p{L}])${LEVEL}[ -]+(?:(?:written|spoken|and)[ ]+){0,3}(?:(?:knowledge|command|level) of )?${L}(?![\p{L}])${NOT_A_SPEAKER}`, "iu"),
  new RegExp(String.raw`(?<![\p{L}])${L}\s*(?:\(|,\s*|:\s*|at |auf |als |level )?\s*(?:a2|b1|b2|c1|c2|muttersprache|muttersprachlich|fluent|fließend|verhandlungssicher|skills?(?![\p{L}]))`, "iu"),
  new RegExp(String.raw`(?<![\p{L}])${L}\s+(?:language )?(?:skills )?(?:is|are|ist|sind)\s+(?:a |an |ein |unsere |our )?(?:must|required|essential|necessary|needed|mandatory|plus|advantage|voraussetzung|erforderlich|pflicht|von vorteil|teamsprache|arbeitssprache|firmensprache|(?:working|team|company) language)`, "iu"),
  new RegExp(String.raw`(?<![\p{L}])(?:you speak|speak|du sprichst|sie sprechen|sprichst)\s+(?:(?:very good|good|fluent|sehr gut|gut|fließend)\s+)?${L}(?![\p{L}])`, "iu"),
  new RegExp(String.raw`(?<![\p{L}])(?:${LANGUAGES.map((l) => l[1]).join("|")})[- ]?(?:sprach)?kenntnisse`, "iu"),
  new RegExp(String.raw`(?:working|team|company) language is ${L}`, "iu"),
  new RegExp(String.raw`(?<![\p{L}])(?:conversation in|converse in|auf) ${L}(?![\p{L}])(?:\s+(?:oder|und)\s+${L})?(?<=conversation in ${L}|converse in ${L}|verständigen ${L})`, "iu"),
  new RegExp(String.raw`(?<![\p{L}])(?:conversation|converse) in ${L}(?![\p{L}])`, "iu"),
  new RegExp(String.raw`(?<![\p{L}])auf ${L}[^.]{0,30}?verständigen`, "iu"),
  new RegExp(String.raw`(?<![\p{L}])(?:speak|write)(?: and (?:write|speak))? ${L}(?![\p{L}])${NOT_A_SPEAKER}`, "iu"),
  new RegExp(String.raw`(?<![\p{L}])${L}(?![\p{L}])${NOT_A_SPEAKER}[^.]{0,40}?(?<![\p{L}])(?:a2|b1|b2|c1|c2|niveau|in wort und schrift|wünschenswert|von vorteil|lovely extra|good enough)(?![\p{L}])`, "iu"),
];

const ENROLMENT = /(?<![\p{L}])(?:enrol+ed (?:at|in|as|on)|enrol+ment|(?:you are|you're|currently) (?:currently )?(?:studying|enrol+ed)|(?:you are|you're) (?:a )?(?:full[- ]time )?student|must be (?:a )?(?:studying|student)|registered student|immatrikul\p{L}*|eingeschrieben\p{L}*|du studierst|sie studieren|laufendes (?:\p{L}+ )?studium)(?![\p{L}])/iu;

const LICENCE = /(?<![\p{L}])(?:(?:driving|driver'?s) licen[cs]e|full (?:uk )?(?:clean )?licen[cs]e|forklift (?:truck )?(?:licen[cs]e|ticket|certificate)|category [a-z]{1,2}\d? (?:driving )?licen[cs]e|\p{L}*führerschein\p{L}*|fahrerlaubnis|staplerschein)(?![\p{L}])/iu;

const DEGREE = /(?<![\p{L}\d°])(?:bachelor(?:'?s)?(?: degree)?|master'?s(?![\p{L}])(?: degree)?|master(?= (?:degree|of (?:science|arts|business|engineering)|or bachelor|oder bachelor))|(?<!360[ -]?)degree(?= (?:in|or)\b)|(?:a|university|college|relevant|nursing|technical) degree|degree level|diploma|phd|doctorate|nvq|hnc|hnd|(?<!to a )(?!(?:360|high|some|one|a|the) )\p{L}{4,} degree(?! of)|staatlich(?:e anerkennung als| anerkannte[rn]?)|meisterbrief|(?:completed|finished) (?:[\p{L}-]+ ){0,3}(?:apprenticeship|degree|qualification|training)|(?:[\p{L}\d]+ ){0,2}qualification(?!s? (?:needed|required))|abgeschlossene[nsmr]? (?:[\p{L}-]+ ){0,3}(?:studium|ausbildung|berufsausbildung|hochschulstudium|lehre)|studium (?:der|des|im|in)(?![\p{L}])|ausbildung (?:als|in der|im|zum|zur)(?![\p{L}])|hochschulabschluss|berufsabschluss|(?:ein )?abschluss (?:als|in|im)(?![\p{L}]))/iu;

const YEARS = /(?<![\p{L}\d.,])(?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|twelve|ein|einem|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|zwölf)\+?\s*(?:(?:-|–|to|bis)\s*\d{1,2}\s*)?(?:or more\s+)?(?:years?|yrs|jahre[n]?|jahr|months|monate[n]?)(?![\p{L}])/iu;
const OF_WORK = /(?:experience|erfahrung|praxis|(?:years?|yrs) of (?:\p{L}+ ){0,2}work(?![\p{L}])|(?:years?|yrs|months)(?:'|’)?\s+(?:(?:in|as)\s+(?!a row)|or more|behind you|\p{L}+ing(?![\p{L}]))|(?:jahre[n]?|monate[n]?)\s+(?:als|im|in der|arbeit|tätigkeit)(?![\p{L}])|(?:at least|minimum of|mindestens)\s+[\p{L}\d]+\+?\s+(?:years?|months|jahre[n]?|monate[n]?))/iu;
const NOT_WORK = /(?:years? old|of age|jahre alt|years ago|in a row|contract|befristet|vertrag|warranty|(?:after|nach) (?:\p{L}+ |\d+ )?(?:years?|months|jahr|monat)|months? (?:probation|notice)|monate[n]? (?:probezeit|laufzeit)|for (?:\p{L}+ |\d+ )?months)/iu;

const DAYS = String.raw`(?:\d|one|two|three|four|five|ein|zwei|drei|vier|fünf)\s+(?:(?:fixed|festen?)\s+)?(?:days?|tag(?:en|e)?)`;
const PLACE_WORD = /(?<![\p{L}])(?:office|site|studio|büro|präsenz|vor ort|standort|werk|einrichtung|filiale|on[- ]?site)(?![\p{L}])/iu;
const PER_WEEK = new RegExp(String.raw`(?<![\p{L}\d])${DAYS}\s+(?:(?:a|per|each|every|pro|in der|die)\s+(?:week|woche)|präsenz|(?:in the|at (?:our|the)) (?:\p{L}+ )?office|(?:im büro|vor ort))(?![\p{L}])`, "iu");
const ON_SITE = /(?<![\p{L}])(?:(?:based|work(?:ing)?|fully|100 ?%) on[- ]site|on[- ]site(?= (?:in|at|monday|five|every|full|role|position|only)(?![\p{L}]))|(?:präsenz|anwesenheit) (?:in|im|an|am) (?:unsere[mr]? )?(?:einrichtung|werk|büro|standort|studio|praxis|filiale)|office days?(?=.*attendance)|in[- ]office(?= (?:role|position|five|every|full))|office[- ]based|(?:ausschließlich|nur) vor ort|präsenzpflicht|no remote (?:work|option))(?![\p{L}])/iu;
const HOURS = /(?<![\p{L}])(?:opening hours|öffnungszeiten|we are open|geöffnet)(?![\p{L}])/iu;
const WEEKDAY = String.raw`(?:mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?|montags?|dienstags?|mittwochs?|donnerstags?|freitags?|samstags?)`;
const WEEKDAYS = new RegExp(String.raw`(?<![\p{L}])${WEEKDAY}(?:\s*,\s*|\s+(?:and|und|to|bis|through|-|–)\s+)${WEEKDAY}(?![\p{L}])`, "iu");
const THERE = /(?<![\p{L}])(?:(?:presence|präsenz|anwesenheit) (?:in|im|at|on|an|am)|chambers|library|bibliothek|kanzlei|rathaus|salon|shop floor|laden)(?![\p{L}])/iu;
const FIXED_DAYS = /(?<![\p{L}])(?:(?:\d|two|three|four|zwei|drei|vier) (?:fixed|festen) (?:days|tagen?) (?:a|per|pro|in der) (?:week|woche))(?![\p{L}])/iu;
const REMOTE = /(?<![\p{L}])(?:fully remote|100 ?% remote|remote[- ]first|not on[- ]site)(?![\p{L}])/iu;

const DAILY = /(?<![\p{L}])(?:daily|every day|each day|day[- ]to[- ]day|täglich\p{L}*|tagtäglich|jeden tag|tag für tag|from morning to (?:close|night|evening)|all day|every single|den ganzen tag(?: über)?|von morgens bis abends)(?![\p{L}])/iu;
const USED = /(?<![\p{L}])(?:use|uses|using|used|work(?:ing)? (?:in|with|on)|live in|tool|werkzeug|umgang mit|arbeitest (?:\p{L}+ ){0,4}mit|arbeiten (?:\p{L}+ ){0,4}mit|nutzt|verwendest|begleiter|begleitet dich|gezeichnet wird (?:\p{L}+ )?in|on your screen|tapping into|software|[\p{L}-]*system|[\p{L}-]+-app|erfassen|buchst)(?![\p{L}])/iu;
const PEOPLE = /(?<![\p{L}])(?:customers?|clients?|kunden|children|kinder\p{L}*|team|people|menschen|patients?|patienten|guests?|gäste\p{L}*|residents?|students?)(?![\p{L}])/iu;

const PERMIT = /(?<![\p{L}])(?:right to work|work(?:ing)? (?:permit|visa)|work authori[sz]ation|authori[sz]ed to work|eligib(?:le|ility) to work|permission to work|(?:legally )?(?:allowed|entitled|permitted) to work in|visa sponsorship|sponsor(?:ship of)? (?:a |your )?visa|valid visa|visum|arbeitserlaubnis|arbeitsgenehmigung|aufenthaltstitel|aufenthaltserlaubnis)(?![\p{L}])/iu;

const NAMES_ALONE = new RegExp(String.raw`^${L}(?:\s*(?:,|/|or|oder|and|und)\s*${L})*[.!]?$`, "iu");

// work permits as the work itself: "clients appealing work permit refusals", "answer questions about permit applications"
const PERMIT_AS_WORK = /(?<![\p{L}])(?:clients?|mandant\p{L}*|refusals?|appeals?|appealing|applications?|anträge\p{L}*|residents?|enquiries|auskünfte|beratung|files)(?![\p{L}])/iu;

// \"studying for, or already hold\": a graduate may apply. And \"people with ten years in the trade\" are not the applicant.
const OR_DONE = /(?<![\p{L}])(?:or (?:already )?(?:hold|have|completed)|or (?:have )?graduated|recent graduate|oder (?:bereits )?(?:abgeschlossen|absolviert))(?![\p{L}])/iu;
const OTHERS = /(?<![\p{L}])(?:people|colleagues|someone|mentors?|team|kolleg\p{L}*) (?:with|who have)(?![\p{L}])/iu;

const TESTS: Record<Kind, (text: string) => boolean> = {
  permit: (t) => PERMIT.test(t) && !PERMIT_AS_WORK.test(t),
  language: (t) => LANGUAGE.some((re) => re.test(t)),
  enrolment: (t) => ENROLMENT.test(t) && !OR_DONE.test(t),
  licence: (t) => LICENCE.test(t),
  degree: (t) => DEGREE.test(t),
  years: (t) => YEARS.test(t) && OF_WORK.test(t) && !NOT_WORK.test(t) && !OTHERS.test(t),
  office: (t) => !REMOTE.test(t) && ((PER_WEEK.test(t) && PLACE_WORD.test(t)) || FIXED_DAYS.test(t) || ON_SITE.test(t) || (WEEKDAYS.test(t) && (PLACE_WORD.test(t) || THERE.test(t)) && !HOURS.test(t)) || /(?<![\p{L}])(?:präsenz (?:im|in der|in unserem|in unserer) \p{L}+|presence in (?:our|the) \p{L}+)/iu.test(t)),
  tool: (t) => DAILY.test(t) && USED.test(t) && !PEOPLE.test(t),
};

// ---- all of them --------------------------------------------------------------------------------------------------------------------------------------

const flat = (s: string) => s.toLowerCase().replace(/\s+/gu, " ").replace(/[.!?;,:]+$/u, "").trim();

// every condition of the ad, the strictest first, then by kind, then in the ad's order. `quotes` are the requirement rows' own words: one that is not found in the ad's sentences is read too.
export function conditions(ad: string, quotes: string[] = []): Condition[] {
  const read = sentences(ad);
  const all = flat(ad);
  for (const q of quotes) if (q.trim() && !all.includes(flat(q))) read.push({ text: q.trim(), part: "other" });
  const found: Condition[] = [];
  for (const s of read) {
    if (s.part === "offer" || OFFERED.test(s.text) || PERK.test(s.text)) continue;
    const notNeeded = NOT_NEEDED.test(s.text) && !NICE.test(s.text);
    for (const kind of ORDER) {
      // "visa sponsorship is not available" is still about the right to work
      if (notNeeded && kind !== "permit") continue;
      if (!(TESTS[kind](s.text) || (kind === "language" && s.part !== "other" && NAMES_ALONE.test(s.text))) || found.some((f) => f.kind === kind && flat(f.quote) === flat(s.text))) continue;
      found.push({ kind, strict: strictOf(s, kind), quote: s.text });
    }
  }
  const rank = { must: 0, unsaid: 1, nice: 2 };
  return found.sort((a, b) => rank[a.strict] - rank[b.strict] || ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
}

// ---- beside each condition: what the CV shows ---------------------------------------------------------------------------------------------------------
// The CV's own lines, found by word lists; where they find none, the lines the check already showed as proof for the same words. Never a judgement, and nothing at all about the right to work.

export type CvLine = { id: string; text: string };
const MAX_SHOWN = 2;

const word = (alternatives: string) => new RegExp(String.raw`(?<![\p{L}])(?:${alternatives})(?![\p{L}])`, "iu");
const languagesIn = (quote: string) => LANGUAGES.filter(([en, de]) => word(`${en}|${de}(?:kenntnisse)?`).test(quote) || quote.toLowerCase().includes(`${de}kenntnisse`));
const FORKLIFT = /forklift|stapler/iu;
const DRIVING = word(String.raw`(?:driving|driver'?s) licen[cs]es?|full (?:uk )?(?:clean )?licen[cs]e|\p{L}*führerschein\p{L}*|fahrerlaubnis`);
const STUDYING = word(String.raw`student(?:in)?|studying|enrol+ed|immatrikul\p{L}*|eingeschrieben\p{L}*|studium|studiengang|university|universität|hochschule`);
const LEARNED = word(String.raw`degree|bachelor(?:'?s)?|master(?:'s|s)?(?= (?:of|in|degree))|b\.?sc|m\.?sc|diploma|ph\.?d|studium|studiengang|ausbildung|abschluss|apprenticeship|qualification|certificate|zertifikat|gelernte[rn]?`);
const BASED = word("based in|wohnhaft|wohnort|lives? in|living in|located in");
const TOOL_WORDS = /(?<![\p{L}])(?:\p{Lu}[\p{Lu}\d+#]+|\p{Lu}\p{Ll}+\p{Lu}\p{L}*)(?![\p{L}])/gu;
const NOT_A_TOOL = new Set("you your we our the a an in on at it is what with and or du dein deine wir unser die der das mit und als für bei sie ihr this that daily every each".split(" "));
const toolWords = (quote: string) =>
  [...new Set([...(quote.match(TOOL_WORDS) ?? []), ...[...quote.matchAll(/(?<![.!?]\s|^)(?<=\s)\p{Lu}\p{Ll}{2,}/gu)].map((m) => m[0]), ...(quote.match(/^\p{Lu}\p{L}+/u) ?? []), ...[...quote.matchAll(/(?:use|using) (?:a |an |the |our )?(?:[\p{Ll}-]+ )?([\p{Ll}-]{4,})/gu)].map((m) => m[1])])].filter((w) => !NOT_A_TOOL.has(w.toLowerCase()));

export type RowProof = { quote: string; lines: CvLine[] };

// the requirement rows that ask what this condition asks
export function rowsFor<T extends { quote: string }>(c: Condition, rows: T[]): T[] {
  const said = flat(c.quote);
  return rows.filter((r) => flat(r.quote).length > 3 && (said.includes(flat(r.quote)) || flat(r.quote).includes(said)));
}

export function cvShows(c: Condition, cv: CvLine[], rows: (RowProof & { status?: string })[] = []): CvLine[] {
  if (c.kind === "permit") return [];
  // CR-150: years of something the check calls missing, with no line behind it: other jobs are not shown as if they answered it
  const about = rowsFor(c, rows);
  if (c.kind === "years" && about.length > 0 && about.every((r) => r.status === "missing" && r.lines.length === 0)) return [];
  const matching = (test: (text: string) => boolean) => cv.filter((l) => test(l.text)).slice(0, MAX_SHOWN);
  let found: CvLine[] = [];
  if (c.kind === "language") {
    const names = languagesIn(c.quote).map(([en, de]) => word(`${en}|${de}(?:kenntnisse)?`));
    found = matching((t) => names.some((re) => re.test(t)));
  } else if (c.kind === "enrolment") found = matching((t) => STUDYING.test(t));
  else if (c.kind === "licence") found = matching((t) => (FORKLIFT.test(c.quote) ? FORKLIFT.test(t) : DRIVING.test(t) && !FORKLIFT.test(t)));
  else if (c.kind === "degree") found = matching((t) => LEARNED.test(t));
  else if (c.kind === "years") {
    // the CV's own stated years; where it states none, the lines of its jobs that have dates (no date of today is needed: this also runs while the demo page is built)
    found = matching((t) => YEARS.test(t) && !NOT_WORK.test(t));
    const part = partsOf(cv);
    if (found.length === 0) found = cv.filter((l) => isWorkHeading(part.get(l.id) ?? "") && hasSpan(l.text)).slice(0, MAX_SHOWN);
  }
  else if (c.kind === "office") {
    // a city named after "in", or before "office": "in Berlin", "our Manchester office"
    const cities = [...c.quote.matchAll(/(?<![\p{L}])(?:in|near|bei|Standort)\s+(\p{Lu}[\p{L}-]{2,})|(?<![\p{L}])(\p{Lu}\p{Ll}[\p{L}-]+)\s+(?:office|site|Büro)/gu)].map((m) => word(m[1] ?? m[2]));
    found = matching((t) => BASED.test(t) || cities.some((re) => re.test(t)));
  } else if (c.kind === "tool") {
    const tools = toolWords(c.quote).map((w) => word(w.replace(/[+#]/g, "\\$&")));
    found = matching((t) => tools.some((re) => re.test(t)));
  }
  if (found.length > 0) return found;
  return about.flatMap((r) => r.lines).filter((l, i, all) => all.findIndex((x) => x.id === l.id) === i).slice(0, MAX_SHOWN);
}
