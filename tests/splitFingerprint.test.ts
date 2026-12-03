import { describe, expect, it } from "vitest";
import { SPLIT_RULES_VERSION, SPLIT_SETTINGS } from "@/lib/cv/parts";
import { baselineFingerprintOf } from "@/lib/engine/evalEveryCvCheckGuard";
import { loadSavedReading, savedReadingText } from "@/lib/engine/evalEveryCvSave";
import { evalFingerprint } from "@/lib/engine/evalFingerprint";

// EC-7c item 5: the split settings are part of the baseline fingerprint, so a reading made with other settings (or before this) is refused. Invented
// material.

const input = { cvRequest: { kind: "cv" }, adRequest: { kind: "ad" }, vocabulary: "v".repeat(64), pairs: [{ id: "pair-01", cvText: "Boats", adText: "Sails", keyText: "k" }] };
const today = baselineFingerprintOf(input);
const meta = (fingerprint: string) => ({ pair: "pair-01", kind: "cv" as const, fingerprint, keyCommit: "abc", tokens: { input: 1, output: 1 } });

describe("EC-7c 5: the split settings in the fingerprint", () => {
  it("SF1: the settings, by hand", () => {
    expect(SPLIT_SETTINGS).toEqual({
      maxItemsPerPart: 30, maxPartChars: 6000, maxParts: 10, listMinPieces: 6, listMaxAvgPieceChars: 35, listMaxDigitPieces: 1,
      plainLineEstimate: 0.5, headingMaxChars: 60, maxHeadingsMoved: 3, maxSkills: 150, splitRulesVersion: "1",
    });
  });

  it("SF2: today's fingerprint uses them", () => {
    expect(baselineFingerprintOf({ ...input, split: SPLIT_SETTINGS })).toBe(today);
  });

  it("SF3: change any one setting: another fingerprint, and a reading made with it is refused today", () => {
    const names = Object.keys(SPLIT_SETTINGS) as (keyof typeof SPLIT_SETTINGS)[];
    expect(names).toHaveLength(11);
    for (const name of names) {
      const value = SPLIT_SETTINGS[name];
      const other = baselineFingerprintOf({ ...input, split: { ...SPLIT_SETTINGS, [name]: typeof value === "number" ? value + 1 : `${value}x` } });
      expect(other, name).not.toBe(today);
      expect(loadSavedReading(savedReadingText(meta(other), { skills: [] }), today).ok, name).toBe(false);
    }
  });

  it("SF4: a reading saved before this change (the recipe without the settings) is refused", () => {
    const old = evalFingerprint({ request: { cv: input.cvRequest, ad: input.adRequest }, ads: [{ id: "pair-01", text: "Boats\n---\nSails", key: "k" }], vocabulary: input.vocabulary });
    expect(old).not.toBe(today);
    expect(loadSavedReading(savedReadingText(meta(old), { skills: [] }), today).ok).toBe(false);
  });

  // EC-7d: the version of the split RULES, for a rule that changes in code without a number changing. The settings below are written out by hand:
  // a reading saved under them is used today only while the version is "1".
  it("SF5: a reading saved under rules version \"1\" is used today; one saved under another rules version is refused", () => {
    const byHand = {
      maxItemsPerPart: 30, maxPartChars: 6000, maxParts: 10, listMinPieces: 6, listMaxAvgPieceChars: 35, listMaxDigitPieces: 1,
      plainLineEstimate: 0.5, headingMaxChars: 60, maxHeadingsMoved: 3, maxSkills: 150, splitRulesVersion: "1",
    };
    expect(SPLIT_RULES_VERSION).toBe("1");
    const mine = baselineFingerprintOf({ ...input, split: byHand });
    expect(loadSavedReading(savedReadingText(meta(mine), { skills: [] }), today).ok).toBe(true);
    const other = baselineFingerprintOf({ ...input, split: { ...byHand, splitRulesVersion: "0" } });
    expect(loadSavedReading(savedReadingText(meta(other), { skills: [] }), today).ok).toBe(false);
  });
});
