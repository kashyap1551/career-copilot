// CR-150 (finding 4 of the walk): "Fluent German (C1) and good English." and an AI reading with a row for German only: nothing checked the English. Plain code finds such a second language, and the pipeline
// gives it its own row. Deliberately narrow, because a requirement nobody asked for is worse than one missed: only in a sentence that already has a language row, only where the sentence says no "or", only
// a part that names one language and its level and is otherwise made of the plain words below. No AI, no network.

import { languageDemands, languagesIn } from "../languageRule";
import { quoteInText } from "../quoteInText";
import type { Group, ReqType } from "../verdict";
import { groupByWish, sentences } from "../wishRule";

// every word that may stand beside the language's name, in English and German: levels, "skills", "written and spoken", "is a plus"
const PLAIN = new Set(
  (
    "a an and the is are at in of on as your you speak have level least very good great strong solid fluent excellent intermediate basic elementary advanced native near business professional proficiency " +
    "working written spoken writing speaking knowledge skill skills command language required preferred also plus advantage bonus nice to " +
    "sehr gute guten gutes gut fließende fließenden fließendes fließend verhandlungssichere verhandlungssicheren verhandlungssicher ausgezeichnete solide grundkenntnisse muttersprachliche kenntnisse " +
    "sprachkenntnisse wort und schrift auf niveau mindestens mind du sie hast haben sprichst ist sind erforderlich von vorteil wünschenswert ein eine a1 a2 b1 b2 c1 c2"
  ).split(" "),
);
const NAME = /^\p{L}*(?:englisch|deutsch|französisch|spanisch|italienisch|portugiesisch|niederländisch|polnisch|russisch|türkisch|arabisch|chinesisch|japanisch)\p{L}*$/iu;
const isName = (word: string) => languagesIn(word).length === 1 && (NAME.test(word) || /^\p{L}+$/u.test(word));
const plain = (part: string) => (part.match(/[\p{L}\p{N}]+/gu) ?? []).every((w) => PLAIN.has(w.toLowerCase()) || isName(w));

export type UnreadLanguage = { quote: string; group: Group; after: number }; // `after`: the index of the language row in whose sentence it stands

export function unreadLanguages(rows: { type: ReqType; quote: string; group: Group }[], adText: string): UnreadLanguage[] {
  const covered = new Set(rows.flatMap((r) => languagesIn(r.quote)));
  const found: UnreadLanguage[] = [];
  for (const sentence of sentences(adText)) {
    if (/(?<!\p{L})(?:or|oder)(?!\p{L})/iu.test(sentence)) continue;
    const after = rows.findLastIndex((r) => r.type === "language" && quoteInText(r.quote, sentence));
    if (after < 0) continue;
    for (const piece of sentence.split(/,|\s(?:and|und|sowie|as well as)\s/i)) {
      const part = piece.trim().replace(/[.!?:]+$/, "");
      const demands = languageDemands(part);
      if (demands.length !== 1 || demands[0].languages.length !== 1 || covered.has(demands[0].languages[0]) || !plain(part)) continue;
      covered.add(demands[0].languages[0]);
      const anchor = rows[after].group;
      found.push({ quote: part, group: anchor === "must" ? groupByWish("must", part, adText) : anchor, after });
    }
  }
  return found;
}
