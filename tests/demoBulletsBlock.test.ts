import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import DemoBullets from "@/app/demo/DemoBullets";
import { demoBullets } from "@/app/demo/preparedBullets";
import { skills } from "@/fixtures/skills";
import { buildProfile, type ConfirmState } from "@/lib/cv/profile";
import { DEMO_BULLETS_LABEL, DEMO_NO_PREPARED_BULLETS } from "@/lib/demo/messages";
import type { PreparedFile } from "@/lib/demo/prepared";
import { demoConfirm, startDemo } from "@/lib/demo/start";
import { openJob } from "@/lib/saved/openJob";
import * as messages from "@/lib/saved/messages";
import { HAND } from "./demoBulletsHand";

// CR-22, tests first: the bullets block of the demo. It shows prepared bullets only for the pairs the page would build NOW, never a bullet today's checks
// would drop, asks nothing of anybody, and is not drawn at all while the prepared file is empty (the live demo does not change before the owner's run).
// Every expected line is worked out by hand from the invented CV and ads (tests/demoBulletsHand.ts). Invented text only; no AI.

const L3 = "Wrote SQL queries to reconcile order data";
const L4 = "Built monthly dashboards in Tableau";
const L5 = "Kept the weekly sales sheet in Excel";
const meta = { requestHash: "5e3da9fa30", model: "invented-fixture-not-a-model", date: "2026-12-05" };
const INSIGHT = {
  title: "Insight Analyst",
  company: "Quillon Foods Ltd",
  ...meta,
  bullets: [
    { requirement: "SQL is required.", line: 3, text: "Wrote SQL queries" },
    { requirement: "Tableau is required.", line: 4, text: L4 },
    { requirement: "Excel is a plus.", line: 5, text: "Kept the weekly sales sheet" },
  ],
};
const FILE: PreparedFile = { ads: [INSIGHT] };
const EMPTY: PreparedFile = { ads: [] };

const SHOWN = [
  { pair: 1, line: 3, text: "Wrote SQL queries", source: `from your CV line 3: "${L3}"` },
  { pair: 2, line: 4, text: L4, source: "from your CV line 4" },
  { pair: 3, line: 5, text: "Kept the weekly sales sheet", source: `from your CV line 5: "${L5}"` },
];

// The demo as the page has it: the state from startDemo, the profile for the given ticks, an ad opened as the list opens it.
async function world(patch: Partial<ConfirmState> = {}) {
  const demo = await startDemo();
  const built = buildProfile(demo.cv.lines, demo.cv.result.skills, { ...demoConfirm(demo), ...patch }, skills);
  const job = (title: string) => {
    const record = demo.ads.find((a) => a.reading.job.title === title)!;
    const opened = openJob(record, { stamps: demo.ctx.stamps, skills });
    if (opened.kind === "newer-version") throw new Error("not opened");
    return opened.reading.job;
  };
  return { demo, built, job };
}

const decode = (t: string) => t.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const tags = (html: string, tag: string) => [...html.matchAll(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "g"))].map((m) => decode(m[1]));
const draw = async (prepared: PreparedFile, title: string, patch: Partial<ConfirmState> = {}) => {
  const { built, job } = await world(patch);
  return renderToStaticMarkup(createElement(DemoBullets, { job: job(title), built, prepared }));
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("CR-22: the two new lines (DRAFT for the owner)", () => {
  it("DB1: the exact words", () => {
    expect(DEMO_BULLETS_LABEL).toBe("Prepared in advance by AI from this invented CV, and checked by code. No AI is used here.");
    expect(DEMO_NO_PREPARED_BULLETS).toBe("No prepared bullets for this ad.");
  });
});

describe("CR-22: what the demo's bullets block shows", () => {
  it("DB2: the visitor's start is the one the page uses: three skills ticked and the city Berlin", async () => {
    const { demo } = await world();
    expect(demoConfirm(demo)).toEqual({ keptIds: ["sql", "tableau", "excel"], added: [], inProgress: [], languages: [], cities: "Berlin", workModes: [], years: "", availableFrom: "" });
    const page = readFileSync(join(process.cwd(), "app/demo/page.tsx"), "utf8");
    expect(page).toContain("demoConfirm(");
    expect(page).toContain("<DemoBullets");
  });

  it("DB3: an empty file draws nothing at all, for an ad with pairs and for an ad with none", async () => {
    const { built, job } = await world();
    for (const title of ["Insight Analyst", "Campaign Analyst"]) {
      expect(demoBullets(EMPTY, job(title), built)).toEqual({ kind: "hidden" });
      expect(await draw(EMPTY, title)).toBe("");
    }
    expect(demoBullets(null, job("Insight Analyst"), built)).toEqual({ kind: "hidden" });
  });

  it("DB4: the prepared bullets of the ad, in pair order, each with the usual line it came from", async () => {
    const { built, job } = await world();
    expect(demoBullets(FILE, job("Insight Analyst"), built)).toEqual({ kind: "shown", bullets: SHOWN });
    // the order of the file does not matter
    const turned: PreparedFile = { ads: [{ ...INSIGHT, bullets: [...INSIGHT.bullets].reverse() }] };
    expect(demoBullets(turned, job("Insight Analyst"), built)).toEqual({ kind: "shown", bullets: SHOWN });
  });

  it("DB5: drawn: the title, the new label, the intro, the bullets, their lines and the copy button; no write button, no tick, no notice about sending", async () => {
    const html = await draw(FILE, "Insight Analyst");
    const paragraphs = tags(html, "p");
    expect(paragraphs).toContain(messages.BULLETS_TITLE);
    expect(paragraphs).toContain(DEMO_BULLETS_LABEL);
    expect(paragraphs).toContain(messages.BULLETS_INTRO);
    for (const b of SHOWN) {
      expect(paragraphs).toContain(b.text);
      expect(paragraphs).toContain(b.source);
    }
    expect(tags(html, "button")).toEqual([messages.BULLETS_COPY]);
    expect(html).not.toContain("<input");
    expect(html).not.toContain("<a ");
    const words = decode(html.replace(/<[^>]*>/g, " "));
    expect(words).not.toContain(messages.BULLETS_BUTTON_OPEN);
    expect(words).not.toContain(messages.BULLETS_BUTTON_CLOSE);
    expect(words).not.toContain(messages.bulletsNotice(5));
    expect(words).not.toContain("Groq");
    expect(words).not.toContain("Tick");
  });

  it("DB6: an unticked skill takes its pair, and its bullet, away; ticking it again brings it back", async () => {
    const { built, job } = await world({ keptIds: ["sql", "excel"] });
    const state = demoBullets(FILE, job("Insight Analyst"), built);
    // Excel is pair 2 now; the Tableau bullet is gone with its pair
    expect(state).toEqual({ kind: "shown", bullets: [SHOWN[0], { ...SHOWN[2], pair: 2 }] });
    const again = await world();
    expect(demoBullets(FILE, again.job("Insight Analyst"), again.built)).toEqual({ kind: "shown", bullets: SHOWN });
  });

  it("DB7: with no pair left, today's sentence; an ad that never had a pair says the same, whatever the file holds for it", async () => {
    const none = await world({ keptIds: [] });
    expect(demoBullets(FILE, none.job("Insight Analyst"), none.built)).toEqual({ kind: "nothing" });
    expect(tags(await draw(FILE, "Insight Analyst", { keptIds: [] }), "p")).toEqual([messages.BULLETS_NOTHING_TO_WRITE]);
    const stale: PreparedFile = { ads: [{ title: "Campaign Analyst", company: "Yarrowdale Games Ltd", ...meta, bullets: [{ requirement: "SQL is required.", line: 3, text: "Wrote SQL queries" }] }] };
    const { built, job } = await world();
    expect(demoBullets(stale, job("Campaign Analyst"), built)).toEqual({ kind: "nothing" });
  });

  it("DB8: an ad with pairs and no prepared bullet shows the one plain line", async () => {
    const { built, job } = await world();
    expect(demoBullets(FILE, job("Records Clerk"), built)).toEqual({ kind: "none" }); // not in the file
    expect(demoBullets({ ads: [{ ...INSIGHT, bullets: [] }] }, job("Insight Analyst"), built)).toEqual({ kind: "none" }); // nothing accepted
    const html = await draw(FILE, "Records Clerk");
    expect(tags(html, "p")).toEqual([DEMO_NO_PREPARED_BULLETS]);
    expect(html).not.toContain("<button");
    // only the Tableau bullet is prepared and Tableau is unticked: pairs are left, bullets are not
    const only = await world({ keptIds: ["sql", "excel"] });
    expect(demoBullets({ ads: [{ ...INSIGHT, bullets: [INSIGHT.bullets[1]] }] }, only.job("Insight Analyst"), only.built)).toEqual({ kind: "none" });
  });

  it("DB9: a stored bullet that today's checks would drop is not shown", async () => {
    const claim = { requirement: "Excel is a plus.", line: 5, text: "Managed the weekly sales sheet in Excel" };
    const { built, job } = await world();
    expect(demoBullets({ ads: [{ ...INSIGHT, bullets: [INSIGHT.bullets[0], claim] }] }, job("Insight Analyst"), built)).toEqual({ kind: "shown", bullets: [SHOWN[0]] });
    expect(demoBullets({ ads: [{ ...INSIGHT, bullets: [claim] }] }, job("Insight Analyst"), built)).toEqual({ kind: "none" });
  });

  it("DB10: a stored bullet whose requirement words or line number are not a pair of the page now is not shown, and another ad's bullets never are", async () => {
    const { built, job } = await world();
    const wrong: PreparedFile = {
      ads: [{ ...INSIGHT, bullets: [{ requirement: "SQL is a plus.", line: 3, text: "Wrote SQL queries" }, { requirement: "SQL is required.", line: 4, text: "Wrote SQL queries" }] }],
    };
    expect(demoBullets(wrong, job("Insight Analyst"), built)).toEqual({ kind: "none" });
    expect(demoBullets({ ads: [{ ...INSIGHT, company: "Somebody Else Ltd" }] }, job("Insight Analyst"), built)).toEqual({ kind: "none" });
  });

  it("DB11: nothing is asked of anybody and nothing of the browser's stores is touched, over every ad and an untick", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    let other = 0;
    vi.stubGlobal("XMLHttpRequest", class { constructor() { other++; } });
    vi.stubGlobal("navigator", { sendBeacon: () => (other++, true) });
    const hits: string[] = [];
    for (const name of ["indexedDB", "sessionStorage", "localStorage"]) vi.stubGlobal(name, new Proxy({}, { get: (_t, p) => (hits.push(`${name}.${String(p)}`), undefined) }));
    for (const patch of [{}, { keptIds: ["sql"] }]) {
      for (const ad of HAND) await draw(FILE, ad.title, patch);
    }
    expect([fetchSpy.mock.calls.length, other, hits]).toEqual([0, 0, []]);
  });
});
