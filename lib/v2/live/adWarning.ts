// CR-68 B1: does this text look like a job ad? Pure code, run in the browser as the box fills; it only decides whether a warning shows, never whether the check may run. The link reader's own check
// (lib/joblink/looksLikeAd.ts) is looser and let a page that is not an ad through (the reviewer's live check, 2026-12-08).
// The rules: at least 15 words; and 2 points. One point for each KIND of job phrase found (hiring, asking, tasks, applying, terms), and one more for a line that is a job ad's heading.

const MIN_WORDS = 15;

const KINDS: RegExp[] = [
  // someone is wanted
  /\b(we(['’]re| are)? (looking for|hiring|seeking|need someone)|is (looking for|hiring|seeking)|join our (team|company)|vacancy)\b|\bwanted\b|\(m\/[wf]\/d\)|\(f\/m\/d\)|\bwir suchen\b|\bgesucht\b/i,
  // what is asked of the person
  /\b(you(['’]ll)? bring|your profile|what you bring|who you are|requirements:|qualifications:|years?['’]? (of )?(\p{L}+[ -])?experience|experience (in|with|as|of|leading|working)|you must|must have|erfahrung(en)? (in|mit|im)|kenntnisse|du bringst|sie bringen|dein profil|ihr profil)\b/iu,
  // what the job does
  /\b(responsibilities|responsible for|your tasks|what you(['’]ll| will) do|in this role|deine aufgaben|ihre aufgaben)\b/i,
  // how to apply
  /\b(apply (now|by|for|online|via|to)|to apply|your application|send (us )?your (cv|resume|résumé)|applicants|candidates|bewerbung|bewirb|bewerben)\b/i,
  // the terms of the job
  /\b(salary|full[- ]time|part[- ]time|per hour|hours (a|per) week|permanent (role|position|contract)|fixed[- ]term|we offer|gehalt|vollzeit|teilzeit|stunden pro woche|wir bieten)\b/i,
];

const HEADING =
  /^\s*((job|role|key|main|your|the|minimum|preferred|essential)\s+)?(requirements|qualifications|responsibilities|duties|tasks|profile|what you(['’]ll| will) do|what you bring|what we(['’]re| are) looking for|what we ask( of you)?|what we need|who you are|anforderungen|aufgaben|profil|deine aufgaben|ihre aufgaben|dein profil|ihr profil|was du mitbringst|was sie mitbringen)\s*:?\s*$/im;

export function seemsLikeJobAd(text: string): boolean {
  if (text.split(/\s+/).filter(Boolean).length < MIN_WORDS) return false;
  const points = KINDS.filter((k) => k.test(text)).length + (HEADING.test(text) ? 1 : 0);
  return points >= 2;
}
