import { createElement } from "react";
import { describe, expect, it } from "vitest";
import ResultView from "@/app/v2/ResultView";
import type { LiveReport, LiveRow } from "@/lib/v2/live/pipeline";
import { liveBlocker } from "@/lib/v2/live/blocker";
import * as L from "@/lib/v2/live/wording";
import { blockerKinds, verdict, type Judged } from "@/lib/v2/verdict";
import { liveReport } from "../../e2e/v2liveMaterial";
import { words } from "../v2live/pageText";

// CR-106 bug 2: the sentence under the counts names only what is really missing. Expected values worked BY HAND from verdict.ts's own test: a must-have of type language or logistics with status missing is the blocker;
// a nice-to-have, a quality, a status of partly, met or can't tell is not.
const item = (group: Judged["group"], type: Judged["type"], status: Judged["status"]): Judged => ({ group, type, status });

describe("CR-106: which kind of must-have is missing", () => {
  it("K1: one missing language", () => expect(blockerKinds([item("must", "language", "missing"), item("must", "tool", "met")])).toEqual({ language: true, logistics: false }));
  it("K2: one missing logistics must-have", () => expect(blockerKinds([item("must", "logistics", "missing"), item("must", "tool", "met")])).toEqual({ language: false, logistics: true }));
  it("K3: both", () => expect(blockerKinds([item("must", "language", "missing"), item("must", "logistics", "missing")])).toEqual({ language: true, logistics: true }));
  it("K4: neither: a nice-to-have language, a partly language, a can't-tell logistics row, a missing tool", () =>
    expect(blockerKinds([item("nice", "language", "missing"), item("must", "language", "partly"), item("must", "logistics", "cant_tell"), item("must", "tool", "missing")])).toEqual({ language: false, logistics: false }));
  it("K5: it agrees with the verdict's own yes or no, for every combination of group, type and status", () => {
    const groups: Judged["group"][] = ["must", "nice", "task"];
    const types: Judged["type"][] = ["tool", "experience", "education", "quality", "language", "logistics"];
    const statuses: Judged["status"][] = ["met", "partly", "missing", "cant_tell", "unconfirmed"];
    for (const g of groups) for (const t of types) for (const s of statuses) {
      const items = [item(g, t, s), item("must", "tool", "met"), item("must", "tool", "met"), item("must", "tool", "met")];
      const k = blockerKinds(items);
      expect(k.language || k.logistics, `${g} ${t} ${s}`).toBe(verdict(items).blocker);
    }
  });
});

describe("CR-106: the sentence", () => {
  it("S1: three sentences, each naming only its kind", () => {
    expect(liveBlocker({ language: true, logistics: false })).toBe(L.LIVE_BLOCKER_LANGUAGE);
    expect(liveBlocker({ language: false, logistics: true })).toBe(L.LIVE_BLOCKER_LOGISTICS);
    expect(liveBlocker({ language: true, logistics: true })).toBe(L.LIVE_BLOCKER_BOTH);
    expect(liveBlocker({ language: false, logistics: false })).toBeNull();
    expect(L.LIVE_BLOCKER_LANGUAGE).toBe("A must-have language requirement is missing.");
    expect(L.LIVE_BLOCKER_LOGISTICS).toBe("A must-have logistics requirement is missing.");
    expect(L.LIVE_BLOCKER_BOTH).toBe("A must-have language requirement and a must-have logistics requirement are missing.");
    expect(L.LIVE_BLOCKER_LANGUAGE).not.toMatch(/logistics/);
    expect(L.LIVE_BLOCKER_LOGISTICS).not.toMatch(/language/);
  });
});

// the page: report A (standIns, by hand): R2 language must missing (code: language level), R5 logistics must met (hours), R1 met, R3 partly
const asked = (report: LiveReport, change: Record<string, Partial<LiveRow>>): LiveReport => {
  const rows = report.rows.map((r) => ({ ...r, ...(change[r.id] ?? {}) }));
  return { ...report, rows, verdict: verdict(rows.filter((r) => r.rule !== "condition").map((r) => ({ group: r.group, type: r.type, status: r.status }))) };
};
const draw = (report: LiveReport) => words(createElement(ResultView, { report, onAgain: () => {} }));
const ALL = [L.LIVE_BLOCKER_LANGUAGE, L.LIVE_BLOCKER_LOGISTICS, L.LIVE_BLOCKER_BOTH];

describe("CR-106: the page", () => {
  it("P1: one missing language: only the language sentence, and the word logistics is nowhere in the sentence line", async () => {
    const page = draw(await liveReport());
    expect(page).toContain(L.LIVE_BLOCKER_LANGUAGE);
    expect(page).not.toContain(L.LIVE_BLOCKER_LOGISTICS);
    expect(page).not.toContain(L.LIVE_BLOCKER_BOTH);
    expect(page).not.toContain("language or logistics");
  });
  it("P2: one missing logistics must-have (the language is met): only the logistics sentence", async () => {
    const page = draw(asked(await liveReport(), { R2: { status: "met" }, R5: { status: "missing" } }));
    expect(page).toContain(L.LIVE_BLOCKER_LOGISTICS);
    expect(ALL.filter((s) => s !== L.LIVE_BLOCKER_LOGISTICS).filter((s) => page.includes(s))).toEqual([]);
  });
  it("P3: both missing: the sentence for both, and neither of the single ones", async () => {
    const page = draw(asked(await liveReport(), { R5: { status: "missing" } }));
    expect(page).toContain(L.LIVE_BLOCKER_BOTH);
    expect(page).not.toContain(L.LIVE_BLOCKER_LANGUAGE);
    expect(page).not.toContain(L.LIVE_BLOCKER_LOGISTICS);
  });
  it("P4: neither missing: no sentence of the three", async () => {
    const page = draw(asked(await liveReport(), { R2: { status: "met" } }));
    expect(ALL.filter((s) => page.includes(s))).toEqual([]);
  });
});
