import { headingText, JOB_HEADING, kindOf } from "../joblink/trimAd";
import { quoteInText } from "./quoteInText";

// CR-126: what the company offers is never a requirement. The AI is told so (lib/v2/promptsF.ts) and still, now and then, reads a line of the benefits part ("We offer hybrid work from our Berlin office, 30 vacation
// days ...") as a must-have; the CV can then "meet" it, and the headline counts one must-have too many. Plain code takes such a requirement out before the requirements are numbered, as withoutHeaderLines
// (lib/v2/check.ts, CR-106) does for the title line; it is not counted as left out, because it was never a requirement. The AI's instruction text is not touched. Pure: no AI, no network.
// Two kinds of benefit text: (1) the lines under a benefits heading (the headings of lib/joblink/trimAd.ts: "We offer", "Benefits", "What we offer", "Perks", "Wir bieten" ...), down to the next heading;
// (2) a sentence that begins "We offer", "We provide", "Wir bieten". A requirement goes only when EVERY place of the ad that holds its quote is benefit text, so a quote that also stands in a requirement line stays
// (when in doubt it is kept, because dropping a real requirement would make the fit look better than it is). A line or sentence that asks something of the person ("you must", "years of experience in ...") is never benefit text.

const OFFER_LEAD = /^\W*(?:what )?(?:we(?:['’]re| are)? (?:can )?(?:offer(?:ing)?|provide|providing)|wir bieten|das bieten wir|wir können (?:dir|ihnen) bieten)\b/i;
const ASKS = /\b(?:you (?:bring|must|need|have)|years?['’]? (?:of )?experience|experience (?:in|with|as|of)|degree in|must have|required|du bringst|sie bringen|du musst|sie müssen|erfahrung (?:in|mit)|mindestens)\b/i;

type Segment = { text: string; benefit: boolean };

const DOT = "․"; // a stop that does not end a sentence, put aside while the line is cut
const sentencesOf = (line: string): string[] =>
  line
    .replace(/\b(?:e\.g|i\.e|z\.B|d\.h|etc|vs|approx|incl|bzw|ca)\./gi, (found) => found.replaceAll(".", DOT))
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replaceAll(DOT, ".").trim())
    .filter((s) => s !== "");

const isBenefitsHeading = (line: string): boolean => {
  const h = headingText(line);
  return h !== null && kindOf(h) === "benefits";
};

// the ad cut into pieces, each marked benefit or not: a benefits heading takes the lines under it; every other line is cut into sentences, and a sentence of the offer kind is a benefit
function segments(adText: string): Segment[] {
  const lines = adText.split(/\r?\n/);
  const out: Segment[] = [];
  // where a benefits section ends: a heading after an empty line, another known heading, or a short job heading ("What you bring")
  const ends = (i: number): boolean => {
    const h = headingText(lines[i]);
    if (h === null) return false;
    return (i > 0 && lines[i - 1].trim() === "") || kindOf(h) !== null || (JOB_HEADING.test(h) && h.split(/\s+/).length <= 6);
  };
  for (let i = 0; i < lines.length; ) {
    if (!isBenefitsHeading(lines[i])) {
      for (const text of sentencesOf(lines[i])) out.push({ text, benefit: OFFER_LEAD.test(text) && !ASKS.test(text) });
      i++;
      continue;
    }
    let end = i + 1;
    // the empty lines under a heading belong to it, and so does the first line of its text, however short
    while (end < lines.length && lines[end].trim() === "") end++;
    if (end < lines.length && !(headingText(lines[end]) !== null && (kindOf(headingText(lines[end])!) !== null || JOB_HEADING.test(lines[end])))) end++;
    while (end < lines.length && !ends(end)) end++;
    for (const text of lines.slice(i + 1, end)) if (text.trim() !== "") out.push({ text, benefit: !ASKS.test(text) });
    i = end;
  }
  return out;
}

export function withoutBenefitLines<R extends { quote: string }>(requirements: R[], adText: string): R[] {
  const pieces = segments(adText);
  if (!pieces.some((p) => p.benefit)) return requirements;
  return requirements.filter((r) => {
    const holding = pieces.filter((p) => quoteInText(r.quote, p.text));
    return holding.length === 0 || holding.some((p) => !p.benefit);
  });
}
