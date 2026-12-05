import type { PackDrop } from "@/lib/engine/packCheck";
import { PACK_COUNTS } from "@/lib/engine/packLimits";
import type { PackAnswer, PackRequest } from "@/lib/schemas/pack";
import {
  packDroppedHead,
  packDroppedLines,
  packFewAsk,
  packFewQuestions,
  packFewWhy,
  packLeftOutLines,
  packLeftOutRequirements,
  packSource,
  PACK_ASK,
  PACK_GAPS,
  PACK_NO_GAPS,
  PACK_NO_OUTLINE,
  PACK_QUESTIONS,
  PACK_SECTION_EMPTY,
  PACK_TITLE,
  PACK_WHY,
} from "@/lib/shell/packWording";

// CR-32: what a checked pack holds and what is said about it, the same for the screen (app/PackBody.tsx) and the downloaded file. Pure.

export type PackData = { pack: PackAnswer; dropped: PackDrop[]; request: PackRequest; leftOut: { requirements: number; lines: number } };

// The must-haves of the request that the report did not show as met: each gets its advice, or a line saying there is none.
export function packGaps(data: PackData) {
  return data.request.requirements
    .filter((r) => r.importance === "must" && (r.result === "missing" || r.result === "partly"))
    .map((requirement) => ({ requirement, gap: data.pack.gaps.find((g) => g.requirement === requirement.id) ?? null }));
}

// The line under a section that has less than a full pack shows; null when it is full, or empty (which has its own line).
export function packShort(data: PackData) {
  const { questions, ask, whyMe } = data.pack;
  return {
    questions: questions.length > 0 && questions.length < PACK_COUNTS.questionsMin ? packFewQuestions(questions.length) : null,
    ask: ask.length > 0 && ask.length < PACK_COUNTS.ask ? packFewAsk(ask.length) : null,
    whyMe: whyMe.length > 0 && whyMe.length < PACK_COUNTS.whyMin ? packFewWhy(whyMe.length) : null,
  };
}

export const packLeftOut = (data: PackData) => [
  ...(data.leftOut.requirements > 0 ? [packLeftOutRequirements(data.leftOut.requirements)] : []),
  ...(data.leftOut.lines > 0 ? [packLeftOutLines(data.leftOut.lines)] : []),
];

export function packAsText(title: string, data: PackData, label: string, gapNone: string): string {
  const { pack } = data;
  const short = packShort(data);
  const or = (lines: string[], note: string | null = null) => (lines.length === 0 ? [PACK_SECTION_EMPTY] : [...lines, ...(note ? [note] : [])]);
  const gaps = packGaps(data).flatMap(({ requirement, gap }) => [
    `- ${requirement.text}`,
    `  ${gap ? gap.advice : gapNone}`,
    ...(gap && gap.line !== null && gap.quote !== null ? [`  ${packSource(gap.line, gap.quote)}`] : []),
  ]);
  const end = [...packLeftOut(data), ...(data.dropped.length > 0 ? [packDroppedHead(data.dropped.length), ...packDroppedLines(data.dropped).map((l) => `- ${l}`)] : [])];
  return [
    `${PACK_TITLE}: ${title}`,
    label,
    "",
    PACK_QUESTIONS,
    ...or(pack.questions.flatMap((q, i) => [`${i + 1}. ${q.question}`, ...(q.points.length === 0 ? [`   ${PACK_NO_OUTLINE}`] : q.points.flatMap((p) => [`   - ${p.text}`, `     ${packSource(p.line, p.quote)}`]))]), short.questions),
    "",
    PACK_GAPS,
    ...(gaps.length > 0 ? gaps : [PACK_NO_GAPS]),
    "",
    PACK_ASK,
    ...or(pack.ask.map((a) => `- ${a}`), short.ask),
    "",
    PACK_WHY,
    ...or(pack.whyMe.flatMap((p) => [`- ${p.text}`, `  ${packSource(p.line, p.quote)}`]), short.whyMe),
    ...(end.length > 0 ? ["", ...end] : []),
    "",
  ].join("\n");
}

export function packFileName(title: string): string {
  const slug = title
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60)
    .replace(/^-+|-+$/g, "");
  return slug === "" ? "interview-pack.txt" : `interview-pack-${slug}.txt`;
}
