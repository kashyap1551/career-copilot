// CR-150, the second walk: the words of the part of an ad that says what the job does ("Your tasks", "Deine Aufgaben"), to point at CV lines that use them. A word match, never proof. No AI, no network.

import { headingOf } from "../decides/find";
import { subjectWords } from "../live/words";

const TASKS = /^(?:your tasks|tasks|your role|responsibilities|what you(?:'ll| will) (?:do|be doing)|deine aufgaben|ihre aufgaben|aufgaben)$/iu;
// words that nearly every ad and CV share, so a match on them says nothing
const EVERYWHERE = new Set(
  "into onto over your yours their them they this that will with also from make makes keep keeps order help helps support work works working team teams other others daily weekly new unsere unser unseren unserer dich dein deine deinen deiner bist auch alle neue neuen sowie dabei unterstützt".split(" "),
);

export function taskWords(ad: string, taskQuotes: string[]): string[] {
  let inside = false;
  const said = [...taskQuotes];
  for (const raw of ad.split(/\r?\n/u)) {
    const line = raw.trim();
    const bare = line.replace(/[:\s]+$/u, "");
    if (!bare) continue;
    if (TASKS.test(bare)) inside = true;
    else if (headingOf(bare) !== null || line.endsWith(":")) inside = false;
    else if (inside) said.push(line);
  }
  return [...new Set(said.flatMap(subjectWords))].filter((w) => w.length >= 4 && !EVERYWHERE.has(w));
}
