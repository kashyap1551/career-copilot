import { describe, expect, it } from "vitest";
import { skills } from "@/fixtures/skills";
import { checkPack, checkPackDetailed, type PackReason } from "@/lib/engine/packCheck";
import { voiceOf } from "@/lib/engine/packLanguage";
import { packRequestSchema, type PackAnswer, type PackRequest } from "@/lib/schemas/pack";
import { PACK_REASON_WORDS } from "@/lib/shell/packWording";
import { answer, GERMAN, point, question, REQUEST } from "./support/packWorld";

// CR-34 C (reviewer's decision, 2026-12-05): new check P11. In a German pack, an item that addresses the person in the other form is dropped ("wrong form
// of address"). With "du" asked: a capital Sie, Ihnen or Ihr INSIDE a sentence (a "Sie" that opens a sentence can mean "she" or "they" and does not
// count). With "Sie" asked: du, dich, dir or dein anywhere. Every verdict worked out by hand before the code. Invented text.

const SIE_AD: PackRequest = {
  ...GERMAN,
  address: "Sie",
  requirements: [
    { id: 1, text: "Sie schreiben Abfragen mit SQL und lesen die Daten.", importance: "must", result: "met", lines: [2] },
    { id: 2, text: "Sie haben Erfahrung mit der Erstellung von Berichten für das Team.", importance: "must", result: "missing", lines: [] },
  ],
};
const run = (a: Partial<PackAnswer>, request: PackRequest) => checkPack(answer(a), request, skills);
const asked = (text: string, request: PackRequest) => run({ questions: [question(text, [], 2)] }, request).dropped[0]?.reason ?? "ok";
const line2 = (text: string) => point(text, 2, "Abfragen in SQL");

describe("CR-34 P11, 'du' asked", () => {
  it("AD1: the two test ads are what they say", () => {
    expect([voiceOf(GERMAN.requirements.map((r) => r.text)).address, voiceOf(SIE_AD.requirements.map((r) => r.text)).address]).toEqual(["du", "Sie"]);
    expect(packRequestSchema.safeParse(SIE_AD).success).toBe(true);
  });
  it("AD2: Sie, Ihnen or Ihr inside a sentence drops", () => {
    expect(asked("Wie würden Sie die Daten für das Team lesen?", GERMAN)).toBe("wrong-address");
    expect(asked("Wie ist die Arbeit mit den Daten für Ihnen?", GERMAN)).toBe("wrong-address");
    expect(asked("Wie passt die Arbeit mit den Daten zu Ihrer Erfahrung?", GERMAN)).toBe("wrong-address");
    expect(asked("Was zeigt dem Team Ihr Bericht mit den Daten?", GERMAN)).toBe("wrong-address");
  });
  it("AD3: a 'Sie' that opens a sentence alone does not count; a small 'sie' or 'ihr' never; 'du' is what was asked", () => {
    expect(asked("Sie sind mit den Daten da. Wie liest du die Daten?", GERMAN)).toBe("ok");
    expect(asked("Was ist das? Sie zeigen die Daten für das Team.", GERMAN)).toBe("ok");
    expect(asked("Wie erklärst du dem Team, was sie mit den Daten und ihr Bericht sollen?", GERMAN)).toBe("ok");
    expect(asked("Wie liest du die Daten für das Team?", GERMAN)).toBe("ok");
  });
});

describe("CR-34 P11, 'Sie' asked", () => {
  it("AD4: du, dich, dir or dein drops, also as the first word", () => {
    expect(asked("Wie liest du die Daten für das Team?", SIE_AD)).toBe("wrong-address");
    expect(asked("Du liest die Daten für das Team?", SIE_AD)).toBe("wrong-address");
    expect(asked("Was ist für dich die Arbeit mit den Daten?", SIE_AD)).toBe("wrong-address");
    expect(asked("Wie gehen Sie mit den Daten um, wenn dein Team fragt?", SIE_AD)).toBe("wrong-address");
    expect(asked("Wer zeigt dir die Daten für das Team?", SIE_AD)).toBe("wrong-address");
  });
  it("AD5: 'Sie' is what was asked; words that only contain du do not count", () => {
    expect(asked("Wie lesen Sie die Daten für das Team?", SIE_AD)).toBe("ok");
    expect(asked("Wie lesen Sie die Daten durch das Team und die Industrie?", SIE_AD)).toBe("ok");
  });
});

describe("CR-34 P11, which items", () => {
  it("AD6: questions, points, advice and 'why me' address the person", () => {
    expect(run({ questions: [question("Wie liest du die Daten?", [line2("Erzähle, wie Sie die Abfragen für den Bericht geschrieben haben.")], 1)] }, GERMAN).dropped.map((d) => [d.part, d.reason])).toEqual([["point", "wrong-address"], ["question", "no-point"]]);
    expect(run({ gaps: [{ requirement: 2, advice: "Sag offen, dass Sie das noch nicht im Lebenslauf haben.", line: null, quote: null }] }, GERMAN).dropped.map((d) => d.reason)).toEqual(["wrong-address"]);
    expect(run({ whyMe: [line2("Mit den Abfragen haben Sie die Daten für den Bericht gelesen.")] }, GERMAN).dropped.map((d) => d.reason)).toEqual(["wrong-address"]);
  });
  it("AD7: a question for the employer speaks to the employer, not to the person: it is not looked at", () => {
    expect(run({ ask: ["Wie arbeiten Sie mit den Daten im Team?"] }, GERMAN).dropped).toEqual([]);
    expect(run({ ask: ["Wie arbeitest du mit den Daten im Team?"] }, SIE_AD).dropped).toEqual([]);
  });
  it("AD8: what stands in quotation marks does not count, and an English pack is never looked at", () => {
    expect(asked('Was heißt für dich „wie Sie es sehen“ bei den Daten?', GERMAN)).toBe("ok");
    expect(run({ ask: ["What do you do with the data?"] }, REQUEST).dropped).toEqual([]);
    expect(run({ whyMe: [point("You wrote SQL queries, as Sie would say in the report.")] }, REQUEST).dropped.map((d) => d.reason)).toEqual(["new-name"]);
  });
  it("AD9: the reason in the reviewer's words, and the word that caused it", () => {
    expect(PACK_REASON_WORDS["wrong-address" as PackReason]).toBe("wrong form of address");
    expect(checkPackDetailed(answer({ questions: [question("Wie würden Sie die Daten für das Team lesen?", [], 2)] }), GERMAN, skills).dropped[0].cause).toBe("Sie");
  });
});
