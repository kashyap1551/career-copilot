import { describe, expect, it } from "vitest";
import { skills } from "@/fixtures/skills";
import { checkPack, type PackReason } from "@/lib/engine/packCheck";
import { PACK_HARD_EXTRA, PACK_HARD_SKILL_IDS, packGuardedSkills } from "@/lib/engine/packSkills";
import type { PackAnswer, PackRequest } from "@/lib/schemas/pack";
import { VOCAB } from "@/lib/vocab";
import { answer, GERMAN, REQUEST } from "./support/packWorld";

// CR-34 B (reviewer's decision, 2026-12-05): P3 guards only against invented HARD skills (tools, products, programming languages, certificates and
// licences, named methods). General activity words that are also on our skill list pass. Every verdict worked out by hand before the code. Invented text.

const reasons = (a: Partial<PackAnswer>, request: PackRequest = REQUEST): PackReason[] => checkPack(answer(a), request, skills).dropped.map((d) => d.reason);
const ask = (text: string, request: PackRequest = REQUEST) => reasons({ ask: [text] }, request)[0] ?? "ok";

describe("CR-34 P3: general activity words pass", () => {
  it("HS1: the five words of the first run, each in a sentence whose material does not name it", () => {
    for (const text of [
      "How does training work here?",
      "How do you like communicating with the team?",
      "What documentation does the team keep?",
      "How is reporting done here?",
      "Who does the data analysis here?",
    ]) expect(ask(text), text).toBe("ok");
  });
  it("HS2: and the like: teamwork, customer service, negotiation, planning, in German too", () => {
    for (const text of ["How is teamwork seen here?", "Is customer service part of the role?", "How much negotiation is there?", "Who does the scheduling?"]) expect(ask(text), text).toBe("ok");
    for (const text of ["Wie läuft die Schulung ab?", "Wer pflegt die Dokumentation im Team?", "Wie wichtig ist die Kommunikation mit dem Team?", "Wer macht die Datenanalyse im Team?"]) expect(ask(text, GERMAN), text).toBe("ok");
  });
});

describe("CR-34 P3: an invented hard skill still drops", () => {
  it("HS3: Kubernetes and Salesforce, in an English pack and in a German one", () => {
    expect(ask("Does the team work with Kubernetes?")).toBe("new-skill");
    expect(ask("Does the team work with Salesforce?")).toBe("new-skill");
    expect(ask("Arbeitet das Team mit Kubernetes?", GERMAN)).toBe("new-skill");
    expect(ask("Arbeitet das Team mit Salesforce?", GERMAN)).toBe("new-skill");
  });
  it("HS4: the reviewer's other examples: Excel, SAP, Zendesk and a forklift licence, none named in the material; SQL is named, so it passes", () => {
    expect(ask("Does the team work with Excel?")).toBe("new-skill");
    expect(ask("Does the team work with SAP?")).toBe("new-skill");
    expect(ask("Does the team work with Zendesk?")).toBe("new-skill");
    expect(ask("Does the job need a forklift licence?")).toBe("new-skill");
    expect(ask("Does the job need a forklift license?")).toBe("new-skill");
    expect(ask("Does the team work with SQL?")).toBe("ok");
  });
  it("HS5: German packs, where the name check is weak, are guarded for these too", () => {
    expect(ask("Arbeitet das Team mit SAP?", GERMAN)).toBe("new-skill");
    expect(ask("Gibt es im Team eine SAP-Schulung?", GERMAN)).toBe("new-skill");
    expect(ask("Braucht man für die Arbeit einen Staplerschein?", GERMAN)).toBe("new-skill");
    expect(ask("Braucht man für die Arbeit eine Gabelstapler‑Lizenz?", GERMAN)).toBe("new-skill"); // written with the long hyphen
    expect(ask("Braucht man für die Arbeit einen Führerschein?", GERMAN)).toBe("new-skill");
  });
  it("HS6: named in the ad or the CV, it passes", () => {
    const request: PackRequest = { ...REQUEST, requirements: [...REQUEST.requirements, { id: 5, text: "You hold a forklift licence and know SAP.", importance: "must", result: "missing", lines: [] }] };
    expect(ask("Does the job need a forklift licence?", request)).toBe("ok");
    expect(ask("Does the team work with SAP?", request)).toBe("ok");
  });
});

describe("CR-34 which skills of our list are hard", () => {
  const hard = new Set(PACK_HARD_SKILL_IDS);
  it("HS7: every id named is on the skill list, once", () => {
    const ids = new Set(VOCAB.map((e) => e.id));
    expect(PACK_HARD_SKILL_IDS.filter((id) => !ids.has(id))).toEqual([]);
    expect(hard.size).toBe(PACK_HARD_SKILL_IDS.length);
  });
  it("HS8: a skill added to the list later must be sorted here: the list has 226 skills, 83 of them hard", () => {
    expect(VOCAB.length, "a new skill: decide in lib/engine/packSkills.ts whether it is a hard one, then change this count").toBe(226);
    expect(PACK_HARD_SKILL_IDS.length).toBe(83);
  });
  it("HS9: tools, products, languages, standards and named methods are hard; activities are not", () => {
    for (const id of ["sql", "excel", "python", "power-bi", "salesforce", "kubernetes", "javascript", "iso-9001", "jira", "scrum", "ab-testing", "google-analytics", "mailchimp"]) expect(hard.has(id), id).toBe(true);
    for (const id of ["communication", "training", "documentation", "reporting", "data-analysis", "teamwork", "customer-service", "dashboards", "negotiation", "logistics", "accounting"]) expect(hard.has(id), id).toBe(false);
  });
  it("HS10: what P3 looks at is the hard ones and the few terms that are not on our list", () => {
    const guarded = packGuardedSkills(skills);
    expect(guarded).toHaveLength(PACK_HARD_SKILL_IDS.length + PACK_HARD_EXTRA.length);
    expect(PACK_HARD_EXTRA.map((s) => s.name)).toEqual(["SAP", "Zendesk", "forklift licence", "driving licence", "first aid certificate"]);
  });
});
