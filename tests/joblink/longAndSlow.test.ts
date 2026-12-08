import { describe, expect, it } from "vitest";
import { LINK_TEXT_LIMIT } from "@/lib/joblink/config";
import { TransportError, type Transport } from "@/lib/joblink/guardedGet";
import * as M from "@/lib/joblink/messages";
import { readLink } from "@/lib/joblink/readLink";
import { RobotsCache } from "@/lib/joblink/robots";
import { trimAd } from "@/lib/joblink/trimAd";
import { V2_MAX_AD_CHARS } from "@/lib/v2/live/config";
import { html, json, PAGE_HTML, PAGE_TEXT, PUBLIC, world, type Answer } from "./material";

// CR-68 B3 and B4: long ads from a link, and slow pages. Every ad is invented; no network (a stand-in transport). Expected values are by hand, before the code was written.

const LIMIT = 8_000;
const pad = (word: string, chars: number) => `${word} `.repeat(Math.ceil(chars / (word.length + 1))).slice(0, chars).trim() + ".";
const DUTIES = Array.from({ length: 12 }, (_, i) => `- Duty ${i + 1}: plan the week's deliveries and write down every change`);
const REQS = Array.from({ length: 14 }, (_, i) => `- Requirement ${i + 1}: two years of careful office work with spreadsheets`);
const EXTRA = ["- Extra: a forklift card", "- Extra: some Spanish"];

const section = (heading: string, body: string) => `${heading}\n\n${body}`;
const AD = [
  "Delivery Planner",
  section("About us", pad("history", 3_000)),
  section("What you will do", DUTIES.join("\n")),
  section("Requirements", REQS.join("\n")),
  section("Nice to have", EXTRA.join("\n")),
  section("Benefits", pad("holiday", 1_400)),
  section("How we're different", pad("friendly", 1_200)),
  section("Equal opportunity employer", pad("fairness", 1_000)),
  section("Beware of recruitment scams", pad("warning", 900)),
].join("\n\n");

describe("CR-68 B3: an ad over the limit loses only its non-job sections", () => {
  it("LS0: the reader's limit is the ad box's limit", () => {
    expect(LINK_TEXT_LIMIT).toBe(LIMIT);
    expect(V2_MAX_AD_CHARS).toBe(LIMIT);
  });
  it("LS1: the invented ad is about 9,500 characters, and comes back under 8,000 with every duty and requirement", () => {
    expect(AD.length).toBeGreaterThan(9_000);
    expect(AD.length).toBeLessThan(10_000);
    const out = trimAd(AD, LIMIT);
    expect(out.text.length).toBeLessThanOrEqual(LIMIT);
    for (const line of [...DUTIES, ...REQS, ...EXTRA]) expect(out.text).toContain(line);
    for (const heading of ["Delivery Planner", "What you will do", "Requirements", "Nice to have"]) expect(out.text).toContain(heading);
    for (const gone of ["About us", "history", "Benefits", "holiday", "How we're different", "friendly", "Equal opportunity employer", "fairness", "Beware of recruitment scams", "warning"]) expect(out.text).not.toContain(gone);
    expect(out.leftOut).toEqual(["company", "benefits", "legal", "scam"]);
  });
  it("LS2: an ad within the limit is not touched", () => {
    const short = AD.slice(0, 3_000);
    expect(trimAd(short, LIMIT)).toEqual({ text: short, leftOut: [] });
  });
  it("LS3: a requirements heading right under 'About us', with no empty line, is kept with its list", () => {
    const text = `Planner\n\nAbout us\n${pad("history", 8_500)}\nRequirements\n${REQS.join("\n")}`;
    const out = trimAd(text, LIMIT);
    for (const line of REQS) expect(out.text).toContain(line);
    expect(out.text).not.toContain("history");
  });
  it("LS4: a non-job section that says what you will do, or asks for experience, is kept", () => {
    const text = `Planner\n\nWhy join us\n\n${pad("holiday", 8_500)}\n\nHere you will order the parts and book the vans.`;
    expect(trimAd(text, LIMIT)).toEqual({ text, leftOut: [] });
  });
  it("LS5: 'About the role' and 'About you' are job sections, never cut; 'About Exampleworks' is about the company", () => {
    const text = [section("About the role", pad("planning", 3_000)), section("About you", pad("careful", 3_000)), section("About Exampleworks", pad("history", 3_000))].join("\n\n");
    const out = trimAd(text, LIMIT);
    expect(out.text).toContain("About the role");
    expect(out.text).toContain("About you");
    expect(out.text).not.toContain("history");
    expect(out.leftOut).toEqual(["company"]);
  });
  it("LS6: the reader gives back the shortened text and says what it left out", async () => {
    const page = `<html><body><main><h1>Delivery Planner</h1><h2>About us</h2><p>${pad("history", 6_000)}</p><h2>Requirements</h2><ul>${REQS.map((r) => `<li>${r.slice(2)}</li>`).join("")}</ul><h2>Benefits</h2><p>${pad("holiday", 2_000)}</p></main></body></html>`;
    const w = world({ "careers.example.org/jobs/planner": html(page) });
    const r = await readLink("https://careers.example.org/jobs/planner", { allowRequest: () => true, robots: new RobotsCache(), transport: w.transport });
    expect(r).toMatchObject({ ok: true, via: "page", leftOut: ["company", "benefits"] });
    if (r.ok) {
      expect(r.text.length).toBeLessThanOrEqual(LIMIT);
      for (const line of REQS) expect(r.text).toContain(line);
    }
  });
  it("LS7: the line the page shows names what was left out (DRAFT)", () => {
    expect(M.LINK_LEFT_OUT(["company", "benefits", "legal", "scam"])).toBe(
      "To fit the limit, we left out: about the company, benefits, equal-opportunity and legal text, scam warnings. The requirements and tasks are kept.",
    );
  });
});

// a stand-in where the first `slow` requests for one address time out, as a slow page does
function slowWorld(answers: Record<string, Answer>, slowKey: string, slow: number) {
  const requests: string[] = [];
  let left = slow;
  const transport: Transport = {
    async lookup() {
      return PUBLIC;
    },
    async request(req) {
      const key = `${req.url.hostname}${req.url.pathname}`;
      requests.push(key);
      expect(req.timeoutMs).toBeGreaterThan(0);
      expect(req.timeoutMs).toBeLessThanOrEqual(10_000); // each try keeps the 10-second limit
      if (key === slowKey && left > 0) {
        left--;
        throw new TransportError("timeout");
      }
      return { status: 404, headers: { "content-type": "text/html" }, body: Buffer.from("not here"), ...(answers[key] ?? {}) };
    },
  };
  return { transport, requests };
}
const deps = () => ({ allowRequest: () => true, robots: new RobotsCache() });

describe("CR-68 B4: a slow page is tried once more", () => {
  const PAGE = "https://careers.example.org/jobs/line-cook";
  const KEY = "careers.example.org/jobs/line-cook";
  it("LS8: slow the first time: the second try reads it", async () => {
    const w = slowWorld({ [KEY]: html(PAGE_HTML) }, KEY, 1);
    expect(await readLink(PAGE, { ...deps(), transport: w.transport })).toEqual({ ok: true, text: PAGE_TEXT, via: "page" });
    expect(w.requests.filter((k) => k === KEY)).toHaveLength(2);
  });
  it("LS9: slow twice: the same sentence as before, and no third try", async () => {
    const w = slowWorld({ [KEY]: html(PAGE_HTML) }, KEY, 5);
    expect(await readLink(PAGE, { ...deps(), transport: w.transport })).toEqual({ ok: false, code: "timeout", message: M.LINK_SLOW });
    expect(w.requests.filter((k) => k === KEY)).toHaveLength(2);
  });
  it("LS10: a job platform's address is tried once more too, and one read still counts once against the cap", async () => {
    const api = "api.lever.co/v0/postings/exampleworks/0a1b2c3d-1111-2222-3333-444455556666";
    const w = slowWorld({ [api]: json({ text: "Line Cook", descriptionPlain: PAGE_TEXT }) }, api, 1);
    let taken = 0;
    const r = await readLink("https://jobs.lever.co/exampleworks/0a1b2c3d-1111-2222-3333-444455556666", { ...deps(), allowRequest: () => (taken++, true), transport: w.transport });
    expect(r).toMatchObject({ ok: true, via: "lever" });
    expect(w.requests).toEqual([api, api]);
    expect(taken).toBe(1);
  });
  it("LS11: a page that answers with an error is not tried again", async () => {
    const w = slowWorld({}, "none", 0);
    await readLink(PAGE, { ...deps(), transport: w.transport });
    expect(w.requests.filter((k) => k === KEY)).toHaveLength(1);
  });
});
