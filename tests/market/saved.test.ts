import { describe, expect, it } from "vitest";
import { addAd, addNote, cvKeyOf, parseMarket, removeAd, setPlan, type MarketData } from "@/lib/v2/market/saved";
import type { MarketAd } from "@/lib/v2/market/types";

// CR-87: what the market view keeps in the browser, and how it changes. Pure; the one line that touches the browser's storage is app/v2/market/browserStore.ts. Invented data.

const CV = ["Reporting analyst", "Wrote SQL queries"];
const ad = (id: string, quote = "SQL is needed", title = "Analyst"): MarketAd => ({
  id,
  title,
  company: "Quillon Foods Ltd",
  checkedAt: "2026-12-11T00:00:00Z",
  rows: [{ id: "R1", group: "must", type: "tool", quote, summary: "SQL", status: "met", condition: false, lines: [], skill: "SQL" }],
});
const added = (data: MarketData | null, a: MarketAd, cv = CV) => {
  const r = addAd(data, cv, a);
  if (!r.ok) throw new Error(r.why);
  return r.data;
};

describe("CR-87 K: the saved market view", () => {
  it("K1: the first ad brings the CV with it; the next is added to it", () => {
    const one = added(null, ad("job-1"));
    expect(one).toMatchObject({ version: 1, cvLines: CV, plans: {}, notes: [] });
    expect(added(one, ad("job-2", "Excel is needed")).ads.map((a) => a.id)).toEqual(["job-1", "job-2"]);
  });
  it("K2: the same ad checked again takes the old one's place, and the old advice for it goes", () => {
    const one = setPlan(added(null, ad("job-1")), "job-1", { items: [], rejected: 0 });
    const again = added(one, ad("job-2"));
    expect(again.ads.map((a) => a.id)).toEqual(["job-2"]);
    expect(again.plans).toEqual({});
  });
  it("K3: an ad checked with another CV is refused, so the counts are about one CV", () => {
    expect(addAd(added(null, ad("job-1")), [...CV, "A new line"], ad("job-2", "Excel"))).toEqual({ ok: false, why: "otherCv" });
    expect(cvKeyOf(CV)).toBe(cvKeyOf([...CV]));
    expect(cvKeyOf(CV)).not.toBe(cvKeyOf([...CV].reverse()));
  });
  it("K4: at most 30 ads", () => {
    let data: MarketData | null = null;
    for (let i = 1; i <= 30; i++) data = added(data, ad(`job-${i}`, `skill ${i}`));
    expect(addAd(data, CV, ad("job-31", "skill 31"))).toEqual({ ok: false, why: "full" });
  });
  it("K5: removing an ad removes its advice and nothing else", () => {
    const two = setPlan(setPlan(added(added(null, ad("job-1")), ad("job-2", "Excel")), "job-1", { items: [], rejected: 0 }), "job-2", { items: [], rejected: 1 });
    const left = removeAd(two, "job-1");
    expect(left.ads.map((a) => a.id)).toEqual(["job-2"]);
    expect(Object.keys(left.plans)).toEqual(["job-2"]);
  });
  it("K6: a 'this is wrong' note is kept, tidied and cut at 500 characters; an empty one is not", () => {
    const one = added(null, ad("job-1"));
    expect(addNote(one, "job-1", "  SQL is not asked for  ", "2026-12-11T00:00:00Z").notes).toEqual([{ about: "job-1", text: "SQL is not asked for", at: "2026-12-11T00:00:00Z" }]);
    expect(addNote(one, "job-1", "a".repeat(900), "x").notes[0].text).toHaveLength(500);
    expect(addNote(one, "job-1", "   ", "x").notes).toEqual([]);
  });
  it("K7: what was saved comes back as it was; nothing saved is nothing; something unreadable says so and is not taken for nothing", () => {
    const one = added(null, ad("job-1"));
    expect(parseMarket(JSON.stringify(one))).toEqual({ data: one, unreadable: false });
    expect(parseMarket(null)).toEqual({ data: null, unreadable: false });
    for (const bad of ["{", "[]", '{"version":2}', JSON.stringify({ ...one, ads: [{ id: 1 }] })]) expect(parseMarket(bad), bad).toEqual({ data: null, unreadable: true });
  });
});
