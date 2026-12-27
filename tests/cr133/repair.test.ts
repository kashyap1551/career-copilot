// CR-133 (part 6), written before the code. The CV file check gets a way in on the front page and in the menu, says what to repair first, how, and what got better on the next file.
// Expected values by hand from the seven checks: text, order, contact, name, headings, fonts, links is the order of importance; a problem comes before a "look at this".
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const at = { path: "/" };
vi.mock("next/navigation", () => ({ usePathname: () => at.path }));

import Hero from "@/app/v2/Hero";
import TopBar from "@/app/TopBar";
import RepairCard from "@/app/v2/ats/RepairCard";
import { compareReports, repairFirst } from "@/lib/v2/ats/repair";
import * as R from "@/lib/v2/ats/repairWording";
import { ATS_TITLE } from "@/lib/v2/ats/wording";
import type { AtsReport, CheckId, Status } from "@/lib/v2/ats/types";
import { words } from "../v2live/pageText";

const IDS: CheckId[] = ["text", "name", "headings", "contact", "order", "fonts", "links"];
const report = (changed: Partial<Record<CheckId, Status>> = {}): AtsReport => ({
  text: "Jane Sample",
  checks: IDS.map((id) => ({ id, status: changed[id] ?? "pass", said: `said ${id}`, found: [], fix: changed[id] ? `fix ${id}` : null })),
});

describe("CR-133: what to repair first", () => {
  it("RF1: by importance, problems before things to look at", () => {
    expect(repairFirst(report({ links: "problem", order: "problem", name: "look" }))?.id).toBe("order");
    expect(repairFirst(report({ text: "look", fonts: "problem" }))?.id).toBe("fonts");
    expect(repairFirst(report({ links: "look", headings: "look" }))?.id).toBe("headings");
  });
  it("RF2: nothing found: nothing to repair", () => {
    expect(repairFirst(report())).toBeNull();
    expect(words(createElement(RepairCard, { report: report(), before: null }))).toContain(R.REPAIR_NONE);
  });
  it("RF3: the card names the check and its own advice (not its sentence, which stands in the list below), the steps for reading order, and how to save again", () => {
    const text = words(createElement(RepairCard, { report: report({ order: "problem" }), before: null }));
    for (const part of [R.REPAIR_FIRST, "Reading order", "fix order", R.REPAIR_APP_TITLE, ...R.REPAIR_STEPS.order!, R.SAVE_AGAIN_TITLE, ...R.SAVE_AGAIN]) expect(text).toContain(part);
    expect(text).not.toContain(R.COMPARED("x.pdf").slice(0, 8));
  });
});

describe("CR-133: what got better", () => {
  it("CP1: better, worse and still to do, by check", () => {
    const before = report({ order: "problem", contact: "look", name: "look" });
    const after = report({ contact: "look", links: "problem", name: "problem" });
    expect(compareReports(before, after)).toEqual({ better: ["order"], worse: ["name", "links"], left: ["name", "contact", "links"] });
  });
  it("CP2: a check that could not run is neither better nor worse", () => {
    const before = report({ text: "problem", name: "skipped", order: "skipped" });
    const after = report({ order: "problem" });
    expect(compareReports(before, after)).toEqual({ better: ["text"], worse: [], left: ["order"] });
  });
  it("CP3: the card names the file it compares with", () => {
    const text = words(createElement(RepairCard, { report: report(), before: { file: "old.pdf", report: report({ order: "problem" }) } }));
    expect(text).toContain(R.COMPARED("old.pdf"));
    expect(text).toContain(R.BETTER("Reading order"));
    const same = words(createElement(RepairCard, { report: report(), before: { file: "old.pdf", report: report() } }));
    expect(same).toContain(R.SAME);
  });
});

describe("CR-133: the ways in", () => {
  it("WY1: the front page offers the file check beside the two buttons, with its sentence, only when it is switched on", () => {
    const on = createElement(Hero, { onCheck: () => {}, fileCheck: true });
    const off = createElement(Hero, { onCheck: () => {}, fileCheck: false });
    expect(renderToStaticMarkup(on)).toContain('href="/v2/ats"');
    expect(words(on)).toContain(ATS_TITLE);
    expect(words(on)).toContain(R.HERO_FILE_LINE);
    expect(renderToStaticMarkup(off)).not.toContain("/v2/ats");
    expect(words(off)).not.toContain(R.HERO_FILE_LINE);
  });
  it("WY2: the menu has it too", () => {
    expect(renderToStaticMarkup(createElement(TopBar, { v2: true, files: true }))).toContain('href="/v2/ats"');
    expect(renderToStaticMarkup(createElement(TopBar, { v2: true }))).not.toContain('href="/v2/ats"');
  });
});
