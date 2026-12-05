import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BulletsBody } from "@/app/BulletsView";
import { askBulletsIfTicked, createBulletsRunner, type BulletsPhase } from "@/app/bullets";
import { forgetConsent, giveConsent } from "@/app/consent";
import type { BulletPair } from "@/lib/engine/bulletPairs";
import { BULLETS_TICK_NEEDED, LINK_PRIVACY_NOTICE } from "@/lib/privacy/messages";
import { bulletsNotice } from "@/lib/saved/messages";
import { bulletsShort } from "@/lib/shell/launchWording";

// CR-12 B2: the bullets button is gated like the check button (EC-3b): the notice, the link that opens the privacy page in a new tab, and the SAME tick as the
// check (the CV box's own, kept for the tab, app/consent.ts; no second box). Written BEFORE the gate existed. Every network call is a fake. Invented text only.
//
// HAND-WORKED EXPECTATIONS
//  BT1  a store with no tick: the outcome is { kind: "tick" } and the sender is never called.
//  BT2  a store with the tick: the sender is called exactly once, with the pairs' body; a { bullets: [], asked: 1 } answer gives "none-passed".
//  BT3  the runner the view uses (no argument): with no tick nothing is fetched and the outcome is "tick"; after the tick one fetch to /api/bullets.
//  BT4  the sentence is exactly "Tick the box before you write the bullets." (approved, CR-13).
//  BT5  the block after a click without a tick: that sentence as an alert, then the notice, and the open button, enabled.
//  BT6  every closed state (idle, tick, nothing passed, failed) shows the notice and one link to /privacy, new tab, with the page's own link words; the
//       waiting and shown states show neither.
//  BT7  source: askBullets( is named in app/ only where it is defined and inside askBulletsIfTicked; the view makes its runner with no argument.
//  BT8  source: the page keys the block with its generation too, so whatever drops the check's answers (a new ad or CV, a saved profile, "Yes, delete
//       everything") also drops the bullets on screen.

const PAIRS: BulletPair[] = [{ id: 1, requirement: "Excel is required.", skillId: "excel", line: 4, text: "Kept the books in Excel" }];
const memoryStore = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};
const nothing = () => new Response(JSON.stringify({ bullets: [], asked: 1, dropped: [{ pair: 1, reason: "missing" }] }), { status: 200, headers: { "content-type": "application/json" } });
const decode = (t: string) => t.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const body = (phase: BulletsPhase) => renderToStaticMarkup(createElement(BulletsBody, { phase, copyStatus: "idle", onPress: () => {}, onHide: () => {}, onCopy: () => {} }));
const links = (html: string) => [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => ({ attrs: m[1], text: decode(m[2]) }));
const CLOSED: BulletsPhase[] = [{ kind: "idle" }, { kind: "tick" }, { kind: "none-passed" }, { kind: "failed", line: "x" }];

afterEach(() => {
  forgetConsent();
  vi.unstubAllGlobals();
});

describe("CR-12 B2: nothing is sent without the tick", () => {
  it("BT1: no tick: the outcome says so and the sender is never called", async () => {
    const post = vi.fn();
    expect(await askBulletsIfTicked(PAIRS, { post, consentStore: memoryStore() })).toEqual({ kind: "tick" });
    expect(post).not.toHaveBeenCalled();
  });

  it("BT2: with the tick: exactly one send", async () => {
    const store = memoryStore();
    giveConsent(store);
    const post = vi.fn(async () => ({ kind: "answer" as const, res: nothing() }));
    expect(await askBulletsIfTicked(PAIRS, { post, consentStore: store })).toEqual({ kind: "none-passed" });
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("BT3: the runner the view uses is the gated one", async () => {
    const fetchFake = vi.fn(async () => nothing());
    vi.stubGlobal("fetch", fetchFake);
    const runner = createBulletsRunner();
    expect(await runner.press(PAIRS)).toEqual({ kind: "tick" });
    expect(fetchFake).not.toHaveBeenCalled();
    giveConsent();
    expect(await runner.press(PAIRS)).toEqual({ kind: "none-passed" });
    expect(fetchFake).toHaveBeenCalledTimes(1);
    expect((fetchFake.mock.calls[0] as unknown as [string])[0]).toBe("/api/bullets");
  });

  it("BT4: the sentence, exactly", () => {
    expect(BULLETS_TICK_NEEDED).toBe("Tick the box before you write the bullets.");
  });

  it("BT5: the block after a click without the tick", () => {
    const html = body({ kind: "tick" });
    const paragraphs = [...html.matchAll(/<p([^>]*)>([\s\S]*?)<\/p>/g)].map((m) => ({ attrs: m[1], text: decode(m[2]) }));
    expect(paragraphs.map((p) => p.text)).toEqual([BULLETS_TICK_NEEDED, bulletsShort(5), bulletsNotice(5)]); // CR-31: a short line, the full notice under Details
    expect(paragraphs[0].attrs).toContain('role="alert"');
    expect(html.match(/<button[^>]*>/g)).toHaveLength(1);
    expect(html).not.toMatch(/<button[^>]*\sdisabled=""/);
  });

  it("BT6: the notice and the privacy link stand in every closed state, and in no other", () => {
    for (const phase of CLOSED) {
      const html = body(phase);
      expect(decode(html), phase.kind).toContain(bulletsNotice(5));
      const found = links(html);
      expect(found.map((l) => l.text), phase.kind).toEqual([LINK_PRIVACY_NOTICE]);
      expect(found[0].attrs, phase.kind).toContain('href="/privacy"');
      expect(found[0].attrs, phase.kind).toContain('target="_blank"');
      expect(found[0].attrs, phase.kind).toContain('rel="noopener noreferrer"');
    }
    for (const phase of [{ kind: "waiting" }, { kind: "shown", bullets: [], dropped: 0 }] as BulletsPhase[]) {
      expect(links(body(phase)), phase.kind).toEqual([]);
      expect(decode(body(phase)), phase.kind).not.toContain(bulletsNotice(5));
    }
  });

  it("BT7: no way around the gate in app/", () => {
    const logic = readFileSync("app/bullets.ts", "utf8").split("\n").filter((l) => !l.trim().startsWith("//"));
    expect(logic.filter((l) => /\baskBullets\(/.test(l)).map((l) => l.trim().split("(")[0])).toEqual(["export async function askBullets", "const gated = await sendIfAcknowledged"]);
    const view = readFileSync("app/BulletsView.tsx", "utf8");
    expect(view).toContain("createBulletsRunner()");
    expect(view).not.toMatch(/\baskBullets\b/);
  });

  it("BT8: whatever drops the check's answers drops the bullets too", () => {
    const page = readFileSync("app/page.tsx", "utf8");
    expect(page).toContain("<BulletsView key={`${generation}|${blockKey(result.job, profile)}`} job={result.job} built={profile} />");
  });
});
