import { describe, expect, it } from "vitest";
import { DailyCap } from "@/lib/v2/live/dailyCap";

// CR-54 part C: the daily cap of checks. By hand, cap 3: the first three takes are allowed (used 1, 2, 3), the fourth is refused; a new UTC day starts again at 1; a cap of 0 refuses at once.
const DAY = 24 * 3600 * 1000;
describe("CR-54 C: the daily cap", () => {
  it("DC1: three are allowed, the fourth is refused, and a refused take does not use anything", () => {
    let now = Date.UTC(2026, 11, 8, 10);
    const cap = new DailyCap(() => now);
    expect(cap.take(3)).toEqual({ ok: true, used: 1 });
    expect(cap.take(3)).toEqual({ ok: true, used: 2 });
    expect(cap.take(3)).toEqual({ ok: true, used: 3 });
    expect(cap.take(3)).toEqual({ ok: false, used: 3 });
    expect(cap.take(3)).toEqual({ ok: false, used: 3 });
    now += 1000;
    expect(cap.take(3).ok).toBe(false);
  });
  it("DC2: the next UTC day starts again", () => {
    let now = Date.UTC(2026, 11, 8, 23, 59);
    const cap = new DailyCap(() => now);
    cap.take(1);
    expect(cap.take(1).ok).toBe(false);
    now = Date.UTC(2026, 11, 9, 0, 1);
    expect(cap.take(1)).toEqual({ ok: true, used: 1 });
    now += DAY;
    expect(cap.take(1)).toEqual({ ok: true, used: 1 });
  });
  it("DC3: a cap of 0 refuses every check", () => {
    expect(new DailyCap(() => 0).take(0)).toEqual({ ok: false, used: 0 });
  });
  it("DC4: a raised cap lets more through on the same day", () => {
    const cap = new DailyCap(() => Date.UTC(2026, 11, 8));
    cap.take(1);
    expect(cap.take(1).ok).toBe(false);
    expect(cap.take(2)).toEqual({ ok: true, used: 2 });
  });
});
