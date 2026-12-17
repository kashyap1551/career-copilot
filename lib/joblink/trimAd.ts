// CR-68 B3: an ad read from a link that is over the limit loses the sections that are not about the job, found by their headings: about the company; benefits and "how we're different"; equal-opportunity
// and legal text; scam warnings. Pure code. It cuts less when in doubt, because the visitor can delete text but cannot get back what was never shown:
//  - a heading that speaks of requirements, tasks, qualifications, skills, experience, the role or you is never cut, whatever else it says;
//  - a section ends at the next line that looks like a heading;
//  - a section that says what you will do, or asks for experience, is kept even under one of these headings.

export type LeftOut = "company" | "benefits" | "legal" | "scam";

export const JOB_HEADING = /require|responsib|qualif|\bdut(y|ies)\b|task|you (will|bring|have|are)|you['’]ll|your (role|profile|skills|experience)|what you|who you are|about you|the role|the job|skills|experience|looking for|aufgaben|anforderung|profil|kenntnisse|qualifikation|mitbring/i;

const CUT: [LeftOut, RegExp][] = [
  ["company", /^(about (us|the company|our company)|who we are|our (story|mission|values|culture)|company (description|overview)|über uns|wer wir sind)$/i],
  ["benefits", /^(((our|the) )?(benefits|perks)( (and|&) (benefits|perks))?|compensation (and|&) benefits|what we offer( you)?|we offer|why (join|work)\b.*|what['’]s in it for you|how we(['’]re| are) different|unsere benefits|wir bieten|das bieten wir( dir| ihnen)?)$/i],
  ["legal", /equal (employment )?opportunit|^eeo\b|diversity|^legal( notice)?$|privacy (notice|policy|statement)|data protection|datenschutz/i],
  ["scam", /(recruit(ment|ing)|job|hiring|employment)[ -](scam|fraud)|(scam|fraud) (warning|alert|notice)|beware of .*(scam|fraud)|fraudulent (job|offer|recruit)/i],
];
// "About Exampleworks": a name with capitals, not "the ...", "this ...", "you" or "our team"
const ABOUT_NAME = /^About (?!(The|This|You|Your|Our|Us)\b)[\p{Lu}\p{N}][\p{L}\p{N}.&'’-]*( [\p{Lu}\p{N}&][\p{L}\p{N}.&'’-]*){0,3}$/u;

const SAYS_THE_JOB = /\b(you will|you['’]ll|you bring|you must|years?['’]? (of )?experience|experience (in|with|as)|degree in|du bringst|sie bringen|erfahrung (in|mit))\b/i;

// a line that could be a heading: short, not a list item, not ending like a sentence
export const headingText = (line: string): string | null => {
  const t = line.trim();
  if (t === "" || t.length > 80 || /^[-•*·]/.test(t) || /[.,;]$/.test(t)) return null;
  return t.replace(/\s*[:?!]+$/, "");
};
export const kindOf = (heading: string): LeftOut | null => {
  if (JOB_HEADING.test(heading)) return null;
  if (ABOUT_NAME.test(heading)) return "company";
  return CUT.find(([, re]) => re.test(heading))?.[0] ?? null;
};

export function trimAd(text: string, limit: number): { text: string; leftOut: LeftOut[] } {
  if (text.length <= limit) return { text, leftOut: [] };
  const lines = text.split("\n");
  // where a section ends: a heading after an empty line, or a line that is itself a job heading or one of the headings above
  const ends = (i: number): boolean => {
    const h = headingText(lines[i]);
    if (h === null) return false;
    return (i > 0 && lines[i - 1].trim() === "") || kindOf(h) !== null || (JOB_HEADING.test(h) && h.split(/\s+/).length <= 6);
  };
  const kept: string[] = [];
  const found = new Set<LeftOut>();
  for (let i = 0; i < lines.length; ) {
    const h = headingText(lines[i]);
    const kind = h === null ? null : kindOf(h);
    if (kind === null) {
      kept.push(lines[i++]);
      continue;
    }
    let end = i + 1;
    // the empty lines under a heading belong to it, and so does the first line of its text, however short
    while (end < lines.length && lines[end].trim() === "") end++;
    if (end < lines.length && !(headingText(lines[end]) !== null && (kindOf(headingText(lines[end])!) !== null || JOB_HEADING.test(lines[end])))) end++;
    while (end < lines.length && !ends(end)) end++;
    const body = lines.slice(i, end);
    if (SAYS_THE_JOB.test(body.join("\n"))) kept.push(...body);
    else found.add(kind);
    i = end;
  }
  const order: LeftOut[] = ["company", "benefits", "legal", "scam"];
  return { text: kept.join("\n").replace(/\n{3,}/g, "\n\n").trim(), leftOut: order.filter((k) => found.has(k)) };
}
