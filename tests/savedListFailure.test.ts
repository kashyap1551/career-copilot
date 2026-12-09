import { describe, expect, it } from "vitest";
import { savedMessage } from "@/lib/saved/messages";
import { readyAfterLoad } from "@/lib/saved/ui";

// CR-74 E: SILENT-2. A list of saved ads that could not be READ is not an empty list: the board would say "no saved ads" about ads that may well be there. By hand: a failed list read makes saving
// "not available" with the sentence the page already uses for a database that cannot be read (as a failed profile read does); a list that was read, even an empty one, changes nothing.

const nothing = { ok: true as const, saved: null };
const list = (jobs: unknown[] = [], corrupted = 0, newer = 0) => ({ ok: true as const, jobs: jobs as never[], corrupted, newer });

describe("CR-74 E: a list that cannot be read is not an empty list", () => {
  it("SL1: a failed list read is 'not available', with the page's own sentence, and shows no ads", () => {
    for (const reason of ["unavailable", "quota", "failed"] as const) {
      const ready = readyAfterLoad(nothing, { ok: false, reason });
      expect(ready.offer).toEqual({ kind: "unavailable", message: savedMessage("unavailable") });
      expect(ready.available).toBe(false);
      expect(ready.ads).toEqual({ list: [], corrupted: 0, newer: 0 });
    }
  });
  it("SL2: a list that was read changes nothing: an empty one is empty, and saving is available", () => {
    const ready = readyAfterLoad(nothing, list());
    expect(ready.offer).toEqual({ kind: "nothing" });
    expect(ready.available).toBe(true);
    expect(ready.ads).toEqual({ list: [], corrupted: 0, newer: 0 });
  });
  it("SL3: the counts of what could not be listed are kept", () => {
    expect(readyAfterLoad(nothing, list([], 2, 1)).ads).toEqual({ list: [], corrupted: 2, newer: 1 });
  });
  it("SL4: a profile that could not be read is as before, whatever the list says", () => {
    const ready = readyAfterLoad({ ok: false, reason: "failed" }, list());
    expect(ready.offer).toEqual({ kind: "unavailable", message: savedMessage("unavailable") });
    expect(ready.available).toBe(false);
  });
});
