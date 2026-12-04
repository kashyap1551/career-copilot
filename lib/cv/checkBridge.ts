import { z } from "zod";
import { proveAnswers, type SentEntry, type SentRequirement } from "../engine/evidenceProof";
import type { ViewAnswer } from "./engineView";

// EC-4a (EC-4 proposal, Part B f): the route's answer (/api/check: accepted answers, positions as sent, 1-based) becomes the answers the engine view
// takes (the requirement's place in the ad, the entry with its CV line). The page PROVES the answers again with the same code the route used
// (lib/engine/evidenceProof.ts), so a damaged or hostile reply can never put an unproven line on the screen. Pure code.

const routeAnswerSchema = z.object({
  answers: z.array(
    z.object({
      requirement: z.number(),
      verdict: z.enum(["met", "partly", "none"]),
      entry: z.number().nullable(),
      quote: z.string().nullable(),
      more: z.array(z.object({ entry: z.number(), quote: z.string() })).optional(), // EC-10b: the proven extra lines the route kept (absent when there are none)
    }),
  ),
  thrownAway: z.number().int().min(0), // never sent to the AI, so .int() is fine here (the ban is for the AI's schema)
  extrasDropped: z.number().int().min(0).optional(), // EC-10b: extras the route dropped (absent when none)
});

// EC-8a: an entry is named "CV line <n>", n the page's own line number. The line of an answer comes from that NAME (the number the AI saw next to the
// text), not from the entry's position or any other field; a name that is not of that form keeps the entry's own line.
const LINE_NAME = /^CV line ([1-9]\d{0,5})$/;
export function lineOfEntryName(name: string, fallback: number): number {
  const m = LINE_NAME.exec(name);
  return m ? Number(m[1]) : fallback;
}

export type CheckSent = { requirements: SentRequirement[]; entries: SentEntry[] };

export function toViewAnswers(sent: CheckSent, body: unknown): { ok: true; answers: ViewAnswer[]; thrownAway: number; extrasDropped?: number } | { ok: false } {
  const parsed = routeAnswerSchema.safeParse(body);
  if (!parsed.success) return { ok: false };
  const proof = proveAnswers(sent.requirements, sent.entries, parsed.data.answers);
  const answers: ViewAnswer[] = [];
  let pageDropped = 0;
  for (const a of proof.accepted) {
    const requirement = sent.requirements.find((r) => r.n === a.requirement);
    if (!requirement) continue;
    answers.push({
      index: requirement.index,
      verdict: a.verdict,
      entry: a.entry === null ? null : { name: a.entry.name, skillId: a.entry.skillId, evidence: { line: lineOfEntryName(a.entry.name, a.entry.line), text: a.entry.text }, inferred: a.entry.inferred },
      quote: a.quote,
      // EC-10b: the extras proven by the page's own proof, in order (the main line is the first of `lines`)
      ...((a.lines?.length ?? 0) > 1
        ? { more: a.lines!.slice(1).map((l) => ({ entry: { name: l.entry.name, skillId: l.entry.skillId, evidence: { line: lineOfEntryName(l.entry.name, l.entry.line), text: l.entry.text }, inferred: l.entry.inferred }, quote: l.quote })) }
        : {}),
    });
    pageDropped += a.extrasDropped ?? 0;
  }
  // The route's own count of dropped extras, plus the ones the page's proof dropped now (a reply as the route sends it drops none).
  const extrasDropped = (parsed.data.extrasDropped ?? 0) + pageDropped;
  return { ok: true, answers, thrownAway: parsed.data.thrownAway + proof.thrownAway.length, ...(extrasDropped > 0 ? { extrasDropped } : {}) };
}
