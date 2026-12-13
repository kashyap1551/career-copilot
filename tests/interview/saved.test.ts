import { describe, expect, it } from "vitest";
import { addAd, parseMarket, removeAd, setInterview, type MarketData, type MarketInterview } from "@/lib/v2/market/saved";
import type { MarketAd } from "@/lib/v2/market/types";

// CR-90: the questions are kept with the ad they are about, in the same browser storage, and go when the ad goes.

const AD: MarketAd = { id: "job-1", title: "Analyst", company: "Quillon Foods Ltd", checkedAt: "2026-12-13T00:00:00Z", rows: [] };
const CV = ["Wrote SQL queries"];
const PREP: MarketInterview = {
  asked: 8,
  dropped: 7,
  rejected: 0,
  items: [{ id: "Q1", requirement: "R1", kind: "strength", status: "met", quote: "Good SQL", summary: "SQL", question: "How do you check a query?", outline: [{ id: "L1", text: "Wrote SQL queries", say: null }] }],
};
const start = (): MarketData => {
  const added = addAd(null, CV, AD);
  if (!added.ok) throw new Error("not added");
  return added.data;
};

describe("CR-90: saved in this browser", () => {
  it("V1: saved and read again", () => {
    const data = setInterview(start(), "job-1", PREP);
    expect(parseMarket(JSON.stringify(data)).data?.interviews).toEqual({ "job-1": PREP });
  });
  it("V2: what was saved before interview prep is still read", () => {
    expect(parseMarket(JSON.stringify(start()))).toEqual({ data: start(), unreadable: false });
  });
  it("V3: removing the ad, or checking it again, removes its questions", () => {
    const data = setInterview(start(), "job-1", PREP);
    expect(removeAd(data, "job-1").interviews).toEqual({});
    const again = addAd(data, CV, { ...AD, id: "job-2" });
    expect(again.ok && again.data.interviews).toEqual({});
  });
});
