import { describe, expect, it } from "vitest";
import { packEvalCases } from "@/fixtures/pack-eval";
import { DEMO_ADS } from "@/lib/demo/data";
import { readsAs, voiceOf } from "@/lib/engine/packLanguage";

// CR-33 (the first eval: three English ads got a German pack): the language of a pack and, for German, the form of address are decided by CODE from the
// requirement lines. Expectations by hand.

describe("CR-33 the voice of an ad, from its requirement lines", () => {
  it("PL1: the eval's eight cases: the English ones 'en', the German ones 'de' with 'du'", () => {
    for (const c of packEvalCases) {
      expect(voiceOf(c.requirements.map((r) => r.text)), c.id).toEqual(c.lang === "de" ? { language: "de", address: "du" } : { language: "en", address: null });
    }
  });

  it("PL2: the demo's ten ads are English", () => {
    for (const a of DEMO_ADS) expect(voiceOf(a.extraction.requirements.map((r) => r.quote)).language, a.title).toBe("en");
  });

  it("PL3: 'du' against 'Sie' by count: du, dich, dir, dein against Sie, Ihnen, Ihr; a small 'sie' (they) does not count; with neither or a tie, 'Sie'", () => {
    expect(voiceOf(["Du hilfst den Gästen, damit sie gern kommen und sie essen."]).address).toBe("du");
    expect(voiceOf(["Dein Profil: das passt zu dir.", "Wir bieten Ihnen viel."]).address).toBe("du");
    expect(voiceOf(["Sie bringen Ihre Erfahrung mit.", "Du bist willkommen."]).address).toBe("Sie");
    expect(voiceOf(["Sichere Kenntnisse in Excel und SAP"])).toEqual({ language: "de", address: "Sie" });
    expect(voiceOf(["Du bist da.", "Sie sind da."]).address).toBe("Sie");
  });

  it("PL4: with no small word at all, an umlaut says German; else English", () => {
    expect(voiceOf(["Führerschein Klasse B"]).language).toBe("de");
    expect(voiceOf(["SQL, Excel, Tableau"])).toEqual({ language: "en", address: null });
  });
});

describe("CR-33 what one text reads as (P9)", () => {
  it("PL5: German, English, or neither; what stands in quotation marks does not count", () => {
    expect(readsAs("Wie stellen Sie die Genauigkeit sicher?")).toBe("de");
    expect(readsAs("How do you keep it accurate?")).toBe("en");
    expect(readsAs("SQL?")).toBeNull();
    expect(readsAs('Beziehen Sie sich auf "Typed up the club minutes".')).toBe("de");
    expect(readsAs("Refer to „Wareneingang gezählt und die Scheine abgelegt“.")).toBe("en");
  });
});
