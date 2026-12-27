// CR-132, part 3 of the night (F59): with the browser's storage full (reading works, writing throws) the consent box could not be ticked and a typed access code was lost, so no check could run.
import { describe, expect, it } from "vitest";
import { forgetAccessCode, keepAccessCode, readAccessCode } from "@/app/accessFetch";
import { forgetConsent, giveConsent, readConsent } from "@/app/consent";

const full = {
  getItem: () => null,
  setItem: () => {
    throw new Error("QuotaExceededError");
  },
  removeItem: () => {},
};

describe("CR-132: a full storage", () => {
  it("FS1: the tick holds in the page's memory, and taking it away works", () => {
    giveConsent(full);
    expect(readConsent(full)).toBe(true);
    forgetConsent(full);
    expect(readConsent(full)).toBe(false);
  });
  it("FS2: the typed code holds in the page's memory, and forgetting it works", () => {
    expect(keepAccessCode("memory-code", full)).toBe(true);
    expect(readAccessCode(full)).toBe("memory-code");
    forgetAccessCode(full);
    expect(readAccessCode(full)).toBeNull();
  });
});
