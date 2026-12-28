// CR-150: a trait that names a piece of work ("accurate data entry") and the CV lines that name that work. CR-81 allows a line beside a trait only where code can check the link: here it is these word
// lists, never the AI's pick. Deliberately few. The lines are shown, never counted, and no status changes. No AI, no network.

import { isHeading } from "../logicalLines";

const WORK: [asked: RegExp, said: RegExp][] = [
  [/data entry|datenerfassung|dateneingabe/iu, /(?<![\p{L}])(?:data entry|entered|keyed|typed|booked|recorded|erfasst|eingegeben)(?![\p{L}])/iu],
  [/(?<![\p{L}])(?:tele)?phone|telefon/iu, /(?<![\p{L}])(?:phoned|telephone|phone|calls|telefoniert|telefonisch)(?![\p{L}])/iu],
  [/(?<![\p{L}])(?:customers?|guests?)|kunden/iu, /(?<![\p{L}])(?:customers?|guests?|kunden\p{L}*|gäste)(?![\p{L}])/iu],
];
const AT_MOST = 2;

export function workLines<T extends { text: string }>(quote: string, lines: T[]): T[] {
  const said = WORK.filter(([asked]) => asked.test(quote)).map(([, re]) => re);
  return lines.filter((l) => !isHeading(l.text) && said.some((re) => re.test(l.text))).slice(0, AT_MOST);
}
