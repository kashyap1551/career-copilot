import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import ApplicationsBoard from "@/app/ApplicationsBoard";
import ApplicationsOff from "@/app/applications/page";
import ApplicationsOn, { ensureStatic as applicationsStatic, metadata as applicationsMeta } from "@/app/applications/v2/page";
import ConfirmBox from "@/app/ConfirmBox";
import { LinkedInOff } from "@/app/LinkedIn";
import PlansOff from "@/app/plans/page";
import PlansOn, { ensureStatic as plansStatic, metadata as plansMeta } from "@/app/plans/v2/page";
import SwitchedOn from "@/app/SwitchedOn";
import { metadata as v2Metadata } from "@/app/v2/page";
import V2Live from "@/app/v2/V2Live";
import { skills } from "@/fixtures/skills";
import { buildProfile, initialConfirm } from "@/lib/cv/profile";
import * as on from "@/lib/shell/switchedWording";
import { MISSING_SETTINGS } from "@/lib/v2/live/wording";
import { config, proxy } from "@/proxy";
import { words } from "./pageText";

// CR-63 B: with the switch V2_ENABLED on, /, /applications, /plans, /demo and /demo/applications say only what version 2 does. Written before the change.
// The new sentences are the owner's approved proposals (2026-12-08), copied by hand from docs/v2/GO-LIVE-WORDING.md, "To remove or replace". A change to one needs the owner's approval again.
// plans-off.txt holds the page as it was before this round; home-on.txt is version 2's first screen as it was, with the one approved sentence put in by hand.
// What a page shows only once the browser has read something (the boards, the demo) is compared word for word in e2e/v2live.e2e.ts (V2L-12 to V2L-15); off, in the unchanged runs of version 1.

const APPROVED = {
  tab: "Career Co-pilot",
  description: "Paste a job ad and see where you stand, requirement by requirement.",
  missingSettings: "This site is not set up to read yet. Please try again later.",
  boardEmpty: "No saved ads on this device.",
  boardNoProfile: "No profile is saved on this device, so no fit level is shown.",
  demoLast: "This demo shows an earlier version of the app. The live version checks your CV against one job ad at a time.",
  hand: "A skill added by hand has no CV line, so it does not count.",
  linkedIn: "It is off in the demo, which sends nothing.",
  cvBox: "The file is read on your device. Your CV is not sent until you press “Check my fit”.",
};

const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");
const at = (path: string) => new Request(`http://localhost:3000${path}`);
const switched = (child: ReactElement) => createElement(SwitchedOn, null, child);
const html = (node: ReactElement) => renderToStaticMarkup(node).replaceAll("&#x27;", "'");
const PAGES = ["/applications", "/plans", "/demo", "/demo/applications"];

afterEach(() => vi.unstubAllEnvs());

describe("CR-63 B: the switch chooses the page, as it does for /privacy", () => {
  it("SP1: on: each of the four pages shows its version 2 page under the same address", () => {
    vi.stubEnv("V2_ENABLED", "true");
    for (const path of PAGES) {
      expect(config.matcher, path).toContain(path);
      expect(proxy(at(path)).headers.get("x-middleware-rewrite"), path).toBe(`http://localhost:3000${path}/v2`);
    }
  });
  it("SP2: off: each of the four goes on as it was", () => {
    for (const value of ["", "false", "yes"]) {
      vi.stubEnv("V2_ENABLED", value);
      for (const path of PAGES) {
        const res = proxy(at(path));
        expect(res.headers.get("x-middleware-next"), path).toBe("1");
        expect(res.headers.get("x-middleware-rewrite"), path).toBeNull();
      }
    }
  });
  it("SP3: the version 2 pages' own addresses: off, there is no such page (as today); on, they lead to the plain address", () => {
    for (const path of PAGES) {
      expect(config.matcher, path).toContain(`${path}/v2`);
      vi.stubEnv("V2_ENABLED", "");
      expect(proxy(at(`${path}/v2`)).headers.get("x-middleware-rewrite"), path).toBe("http://localhost:3000/no-such-page");
      vi.stubEnv("V2_ENABLED", "true");
      const res = proxy(at(`${path}/v2`));
      expect(res.status, path).toBe(307);
      expect(res.headers.get("location"), path).toBe(`http://localhost:3000${path}`);
    }
  });
});

describe("CR-63 B: /plans, the whole page", () => {
  it("SP4: off: word for word today's page", () => {
    expect(words(createElement(PlansOff))).toBe(read("tests/v2live/plans-off.txt"));
  });
  it("SP5: on: the free plan keeps the fit report only; every other word is the same", () => {
    const gone = ["What to learn across your saved ads", "CV bullets for an ad", "Interview pack"];
    const expected = read("tests/v2live/plans-off.txt").split("\n").filter((line) => !gone.includes(line)).join("\n");
    expect(words(createElement(PlansOn))).toBe(expected);
    expect([plansMeta, plansStatic]).toEqual([{ title: "Plans", description: "Planned prices. Nothing is for sale." }, "navigation"]);
  });
});

describe("CR-63 B: / (version 2)", () => {
  it("SP6: the first screen, whole, with the CV box's approved sentence", () => {
    expect(words(createElement(V2Live))).toBe(read("tests/v2live/home-on.txt"));
    expect(read("tests/v2live/home-on.txt")).toContain(APPROVED.cvBox);
  });
  it("SP7: the browser tab and the page description are the site's own (this page is only served with the switch on)", () => {
    expect(v2Metadata).toEqual({ title: APPROVED.tab, description: APPROVED.description });
  });
  it("SP8: the missing-settings message", () => {
    expect(MISSING_SETTINGS).toBe(APPROVED.missingSettings);
  });
});

describe("CR-63 B: /applications and /demo", () => {
  const board = createElement(ApplicationsBoard, { rows: [], onSave: async () => "", onDelete: async () => "" });
  it("SP9: the page before the board is read is the same in both states", () => {
    expect(words(createElement(ApplicationsOn))).toBe(words(createElement(ApplicationsOff)));
    expect([applicationsMeta, applicationsStatic]).toEqual([{ title: "Applications", description: "Your saved ads with their status, next-step date and note, kept in this browser." }, "navigation"]);
  });
  it("SP10: an empty board", () => {
    expect(words(board)).toBe("No saved ads yet. Save an ad on the main page and it appears here.\n");
    expect(words(switched(board))).toBe(`${APPROVED.boardEmpty}\n`);
  });
  it("SP11: the LinkedIn button of the demo", () => {
    const button = createElement(LinkedInOff, { company: "Corvane Tools Ltd" });
    expect(words(button)).toBe("People at Corvane Tools Ltd on LinkedIn\nIn the live app this opens LinkedIn's people search for the company. It is off in the demo, which sends nothing.\n");
    expect(words(switched(button))).toBe(`People at Corvane Tools Ltd on LinkedIn\n${APPROVED.linkedIn}\n`);
  });
  it("SP12: the note on a hand-added skill: on, the one sentence and no \"Details\" under it", () => {
    const confirm = initialConfirm([]);
    const box = createElement(ConfirmBox, { proposals: [], confirm, onChange: () => {}, built: buildProfile([], [], confirm, skills) });
    const part = (s: string) => s.slice(s.indexOf("Add a skill by hand"), s.indexOf('aria-label="Skill name"'));
    expect(part(html(box))).toContain("press “Send for reading” again.");
    expect(part(html(box))).toContain("<details");
    const after = part(html(switched(box)));
    expect(after.split(APPROVED.hand).length - 1).toBe(1);
    expect(after).not.toMatch(/<details|Details|Send for reading/);
  });
  it("SP13: the constants are the approved words; the demo's notice keeps its first two sentences", () => {
    expect([on.BOARD_EMPTY_ON, on.BOARD_NO_PROFILE_ON, on.LINKEDIN_DEMO_ON]).toEqual([APPROVED.boardEmpty, APPROVED.boardNoProfile, APPROVED.linkedIn]);
    expect(on.PLAN_FREE_ITEMS_ON).toEqual(["Fit report with your CV line as proof"]);
    expect(on.DEMO_PREPARED_ON).toBe(`The AI readings and CV bullets in this demo were prepared in advance and are part of this page. No AI is used here, and nothing you do in the demo is sent anywhere. ${APPROVED.demoLast}`);
    expect(on.DEMO_PREPARED_WITH_PACKS_ON).toBe(`The AI readings, CV bullets and interview packs in this demo were prepared in advance and are part of this page. No AI is used here, and nothing you do in the demo is sent anywhere. ${APPROVED.demoLast}`);
  });
});
