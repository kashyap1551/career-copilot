import { describe, expect, it } from "vitest";
import { SPLIT_SETTINGS } from "@/lib/cv/parts";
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
      plainLineEstimate: 0.5, headingMaxChars: 60, maxHeadingsMoved: 3, maxSkills: 150,
    });
  });

  it("SF2: today's fingerprint uses them", () => {
    expect(baselineFingerprintOf({ ...input, split: SPLIT_SETTINGS })).toBe(today);
  });

  it("SF3: change any one setting: another fingerprint, and a reading made with it is refused today", () => {
    const names = Object.keys(SPLIT_SETTINGS) as (keyof typeof SPLIT_SETTINGS)[];
    expect(names).toHaveLength(10);
    for (const name of names) {
      const other = baselineFingerprintOf({ ...input, split: { ...SPLIT_SETTINGS, [name]: SPLIT_SETTINGS[name] + 1 } });
      expect(other, name).not.toBe(today);
      expect(loadSavedReading(savedReadingText(meta(other), { skills: [] }), today).ok, name).toBe(false);
    }
  });

  it("SF4: a reading saved before this change (the recipe without the settings) is refused", () => {
    const old = evalFingerprint({ request: { cv: input.cvRequest, ad: input.adRequest }, ads: [{ id: "pair-01", text: "Boats\n---\nSails", key: "k" }], vocabulary: input.vocabulary });
    expect(old).not.toBe(today);
    expect(loadSavedReading(savedReadingText(meta(old), { skills: [] }), today).ok).toBe(false);
  });
});
