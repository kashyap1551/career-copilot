import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ApplicationsBoard from "@/app/ApplicationsBoard";
import { boardCsv, boardRows, countByStatus, rowsWithStatus, type BoardRow } from "@/app/board";
import { skills } from "@/fixtures/skills";
import { buildProfile, initialConfirm } from "@/lib/cv/profile";
import { buildJob } from "@/lib/engine/fromAd";
import { fromCv } from "@/lib/engine/fromCv";
import { applicationOf, NOTE_MAX, STATUSES } from "@/lib/saved/applications";
import { deleteAll, deleteJob, listJobs, saveApplication, saveJob, type SavedContext } from "@/lib/saved/saved";
import { MemoryStore } from "@/lib/saved/store";
import type { ExtractedAd } from "@/lib/schemas/job";
import * as words from "@/lib/shell/boardWording";

// CR-36: the Applications board. Invented material only. Every expectation is written by hand from the CR-36 prompt: five statuses with "To apply" the
// default; a note of at most 280 characters; the CSV columns "title, company, fit, saved on, status, next step date, note", safe against formulas; removing
// a saved ad removes its row, after a question; "delete everything" takes the board's data too; nothing is sent.
// Where the data sits: the status, date and note are an optional field of the saved ad's own record, so they cannot outlive the ad.

const stamps = { vocabularyHash: "test-vocabulary", readingVersion: "test-reading", adRequestHash: "test-request" };
const context = (day = "2026-12-05"): SavedContext & { store: MemoryStore } => ({ store: new MemoryStore(), stamps, now: () => new Date(`${day}T10:00:00.000Z`) });

function reading(title: string, company: string, text: string) {
  const extraction: ExtractedAd = { title, company, location: null, workMode: null, minYears: null, startDate: null, languages: [], otherConditions: [], requirements: [{ quote: "You write SQL queries.", importance: "must", skills: [{ name: "SQL" }] }] };
  const built = buildJob(extraction, text, skills, { id: "pasted-ad", source: null });
  return { adText: text, extraction, reading: { job: built.job, removed: built.removed, moved: built.moved, unlisted: built.unlisted, notCounted: built.notCounted } };
}
const FIRST = reading("Boat shed helper", "Imaginary Harbour Ltd", "Boat shed helper at Imaginary Harbour Ltd\nYou write SQL queries.");
const SECOND = reading("Clerk", "Müller & Söhne GmbH", "Clerk at Müller & Söhne GmbH\nYou write SQL queries.");

async function two() {
  const ctx = context("2026-12-04");
  const a = await saveJob(ctx, FIRST);
  const b = await saveJob({ ...ctx, now: () => new Date("2026-12-05T10:00:00.000Z") }, SECOND);
  if (!a.ok || !b.ok) throw new Error("not saved");
  return { ctx, a: a.id, b: b.id };
}
const jobs = async (ctx: SavedContext) => {
  const listed = await listJobs(ctx);
  if (!listed.ok) throw new Error("not listed");
  return listed.jobs;
};
const row = (over: Partial<BoardRow> = {}): BoardRow => ({ id: "x", title: "Clerk", company: "Imaginary Harbour Ltd", fit: null, fitError: null, oldReading: null, savedOn: "2026-12-05", status: "to-apply", nextStepDate: null, note: "", ...over });

describe("CR-36 the data of the board", () => {
  it("BD1: the five statuses in order, 280 characters, and the default for an ad that has nothing yet or holds nonsense", () => {
    expect(STATUSES.map((s) => words.STATUS_WORDS[s])).toEqual(["To apply", "Applied", "Interview", "Offer", "Closed"]);
    expect(NOTE_MAX).toBe(280);
    const empty = { status: "to-apply", nextStepDate: null, note: "" };
    expect(applicationOf({})).toEqual(empty);
    expect(applicationOf({ application: "yes" })).toEqual(empty);
    expect(applicationOf({ application: { status: "hired", nextStepDate: "soon", note: 5 } })).toEqual(empty);
    expect(applicationOf({ application: { status: "offer", nextStepDate: "2026-12-11", note: "a".repeat(300) } })).toEqual({ status: "offer", nextStepDate: "2026-12-11", note: "a".repeat(280) });
  });

  it("BD2: a save writes the ad's own record and nothing else, and it is there on the next read", async () => {
    const { ctx, a } = await two();
    const before = await jobs(ctx);
    const writes = ctx.store.writes;
    expect(await saveApplication(ctx, a, { status: "interview", nextStepDate: "2026-12-11", note: "b".repeat(281) })).toEqual({ ok: true, found: true });
    expect(ctx.store.writes).toBe(writes + 1);
    const after = await jobs(ctx);
    const kept = after.find((j) => j.id === a)!;
    expect(applicationOf(kept)).toEqual({ status: "interview", nextStepDate: "2026-12-11", note: "b".repeat(280) });
    expect({ ...kept, application: undefined }).toEqual({ ...before.find((j) => j.id === a)!, application: undefined });
    expect(after.filter((j) => j.id !== a)).toEqual(before.filter((j) => j.id !== a));
    expect(await saveApplication(ctx, a, { status: "closed", nextStepDate: "", note: "" })).toEqual({ ok: true, found: true });
    expect(applicationOf((await jobs(ctx)).find((j) => j.id === a)!)).toEqual({ status: "closed", nextStepDate: null, note: "" });
  });

  it("BD3: an ad that is gone is not brought back; a record of a newer app or a broken one is left as it is", async () => {
    const ctx = context();
    const app = { status: "applied" as const, nextStepDate: null, note: "" };
    expect(await saveApplication(ctx, "nothing-here", app)).toEqual({ ok: true, found: false });
    expect([ctx.store.writes, await ctx.store.list("jobs")]).toEqual([0, []]); // added after the break "a save brings a deleted ad back" turned nothing red
    await ctx.store.put("jobs", "new", { schemaVersion: 99, id: "new" });
    await ctx.store.put("jobs", "bad", { schemaVersion: 1, id: "bad" });
    const writes = ctx.store.writes;
    expect(await saveApplication(ctx, "new", app)).toEqual({ ok: false, reason: "newer-version" });
    expect(await saveApplication(ctx, "bad", app)).toEqual({ ok: false, reason: "corrupted" });
    expect(ctx.store.writes).toBe(writes);
  });

  it("BD4: saving the same ad again keeps its status, date and note", async () => {
    const { ctx, a } = await two();
    await saveApplication(ctx, a, { status: "applied", nextStepDate: "2026-12-11", note: "Sent it." });
    const again = await saveJob(ctx, FIRST);
    expect(again).toEqual({ ok: true, id: a });
    expect(applicationOf((await jobs(ctx)).find((j) => j.id === a)!)).toEqual({ status: "applied", nextStepDate: "2026-12-11", note: "Sent it." });
  });

  it("BD5: deleting the ad takes its status, date and note with it; 'delete everything' takes all of them", async () => {
    const { ctx, a, b } = await two();
    await saveApplication(ctx, a, { status: "applied", nextStepDate: null, note: "Sent it." });
    await saveApplication(ctx, b, { status: "offer", nextStepDate: null, note: "Yes." });
    await deleteJob(ctx, a);
    expect((await jobs(ctx)).map((j) => j.id)).toEqual([b]);
    expect(JSON.stringify(await ctx.store.list("jobs"))).not.toContain("Sent it.");
    await saveJob(ctx, FIRST);
    expect(applicationOf((await jobs(ctx)).find((j) => j.id === a)!)).toEqual({ status: "to-apply", nextStepDate: null, note: "" });
    await deleteAll(ctx);
    expect(await ctx.store.list("jobs")).toEqual([]);
  });

  it("BD6: one row per saved ad, newest first without a profile and with no fit; with a profile the fit is the saved list's own", async () => {
    const { ctx, a, b } = await two();
    await saveApplication(ctx, a, { status: "applied", nextStepDate: "2026-12-11", note: "Sent it." });
    const bare = boardRows(await jobs(ctx), null, skills, stamps);
    expect(bare).toEqual([
      row({ id: b, title: "Clerk", company: "Müller & Söhne GmbH", savedOn: "2026-12-05" }),
      row({ id: a, title: "Boat shed helper", company: "Imaginary Harbour Ltd", savedOn: "2026-12-04", status: "applied", nextStepDate: "2026-12-11", note: "Sent it." }),
    ]);
    const lines = ["Wrote SQL queries for the weekly report"];
    const cv = fromCv({ skills: [{ name: "SQL", line: 1, quote: "Wrote SQL queries" }] }, lines, skills);
    const person = buildProfile(lines, cv.skills, initialConfirm(cv.skills), skills);
    const fitted = boardRows(await jobs(ctx), person, skills, stamps);
    expect(fitted.map((r) => typeof r.fit === "string" && r.fit !== "")).toEqual([true, true]);
  });

  it("BD7: the filters and their counts", () => {
    const rows = [row({ id: "1" }), row({ id: "2" }), row({ id: "3", status: "interview" })];
    expect(countByStatus(rows)).toEqual({ all: 3, "to-apply": 2, applied: 0, interview: 1, offer: 0, closed: 0 });
    expect(rowsWithStatus(rows, "all").map((r) => r.id)).toEqual(["1", "2", "3"]);
    expect(rowsWithStatus(rows, "interview").map((r) => r.id)).toEqual(["3"]);
    expect(rowsWithStatus(rows, "offer")).toEqual([]);
  });

  it("BD8: the CSV, by hand: every cell quoted, quotes doubled, and a cell that a spreadsheet would run as a formula starts with an apostrophe", () => {
    const rows = [
      row({ title: "=HYPERLINK(1)", company: "Müller & Söhne GmbH", status: "applied", nextStepDate: "2026-12-11", note: 'Said "call back"\n-2 days' }),
      row({ title: "Role", company: "+Plus Ltd", fit: "Fine, so far", note: "  =1+1" }),
      row({ title: "-5", company: null, fit: "@x", note: "\tx" }),
    ];
    expect(boardCsv(rows)).toBe(
      "﻿" +
        '"title","company","fit","saved on","status","next step date","note"\r\n' +
        '"\'=HYPERLINK(1)","Müller & Söhne GmbH","","2026-12-05","Applied","2026-12-11","Said ""call back""\n-2 days"\r\n' +
        '"Role","\'+Plus Ltd","Fine, so far","2026-12-05","To apply","","\'  =1+1"\r\n' +
        '"\'-5","","\'@x","2026-12-05","To apply","","\'\tx"\r\n',
    );
    for (const start of ["＝1", "＋1", "－1", "＠1", "\r=1", "\n=1"]) expect(boardCsv([row({ note: start })])).toContain(`"'${start}"`);
  });
});

describe("CR-36 the board drawn without a browser", () => {
  const rows = [row({ id: "1", title: "Boat shed helper", fit: "Fine" }), row({ id: "2", title: "Clerk", company: null, status: "interview", nextStepDate: "2026-12-11", note: "Ring them." })];
  const html = (readOnly: boolean) => renderToStaticMarkup(createElement(ApplicationsBoard, { rows, readOnly, onSave: async () => "", onDelete: async () => "" }));
  const text = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");

  it("BD9: filters with counts, each ad's words, the five statuses, a note of at most 280, save, delete, download and the LinkedIn link", () => {
    const out = html(false);
    for (const label of ["All (2)", "To apply (1)", "Applied (0)", "Interview (1)", "Offer (0)", "Closed (0)"]) expect(out).toContain(`>${label}</button>`);
    expect([...out.matchAll(/<option value="([^"]*)"[^>]*>([^<]*)<\/option>/g)].slice(0, 5).map((m) => m[2])).toEqual(["To apply", "Applied", "Interview", "Offer", "Closed"]);
    expect(text(out)).toContain("Boat shed helper Imaginary Harbour Ltd Fit: Fine Saved on 2026-12-05");
    expect(text(out)).toContain("Fit: not shown");
    expect(out.match(/<textarea[^>]*maxLength="280"/gi)).toHaveLength(2);
    expect(out.match(/type="date"/g)).toHaveLength(2);
    expect(text(out)).toContain("10 of 280 characters");
    expect(out).toContain(">Download as CSV</button>");
    expect(out.match(/>Save<\/button>/g)).toHaveLength(2);
    expect(out.match(/>Delete<\/button>/g)).toHaveLength(2);
    expect(out.match(/linkedin\.com\/search\/results\/people/g)).toHaveLength(1); // the second ad has no company
    expect(out).not.toContain(words.DELETE_AD_QUESTION); // asked only after a press
  });

  it("BD10: read only, as on the demo: the values as words, nothing to type in, save or delete, and the LinkedIn button is off", () => {
    const out = html(true);
    expect(out).not.toMatch(/<select|<textarea|<input|<a [^>]*linkedin/);
    expect(text(out)).toContain("Status: Interview");
    expect(text(out)).toContain("Next step: 2026-12-11");
    expect(text(out)).toContain("Note: Ring them.");
    expect(out).not.toMatch(/>Save<\/button>|>Delete<\/button>/);
    expect(out).toMatch(/<button[^>]*disabled=""[^>]*>People at Imaginary Harbour Ltd on LinkedIn<\/button>/);
    expect(out).toContain(">Download as CSV</button>");
  });

  it("BD11: with no rows the page says how to get one", () => {
    const out = renderToStaticMarkup(createElement(ApplicationsBoard, { rows: [], readOnly: false, onSave: async () => "", onDelete: async () => "" }));
    expect(text(out)).toContain("No saved ads yet. Save an ad on the main page and it appears here.");
    expect(out).not.toContain("<button");
  });
});

describe("CR-36 the words and the wiring", () => {
  const read = (rel: string) => readFileSync(rel, "utf8");

  it("BD12: the question before a saved ad goes, on the board and on the main list, and the question of 'delete everything'", () => {
    expect(words.DELETE_AD_QUESTION).toBe("Delete this saved ad with its status, date and note?");
    expect(read("app/SavedControls.tsx")).toContain("{DELETE_AD_QUESTION}");
    expect(read("app/ApplicationsBoard.tsx")).toContain("{DELETE_AD_QUESTION}");
    expect(read("app/SavedControls.tsx")).toContain("Delete the saved profile, the saved ads, the applications board and everything else saved on this device?");
  });

  it("BD13: nothing in the board's files can send anything, and nothing is written from an effect", () => {
    for (const f of ["app/ApplicationsBoard.tsx", "app/board.ts", "app/applications/LiveBoard.tsx", "app/applications/page.tsx", "app/demo/applications/page.tsx", "lib/saved/applications.ts", "lib/demo/applications.ts"]) {
      const src = read(f).split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
      expect(src, f).not.toMatch(/\bfetch\b|postJson|XMLHttpRequest|sendBeacon|WebSocket|\/api\//); // whole word: <Link prefetch={false}> is not a request
    }
    for (const f of ["app/ApplicationsBoard.tsx", "app/applications/LiveBoard.tsx"]) expect(read(f), f).not.toContain("useEffect");
  });

  it("BD14: 'Applications' stands with the other page links: the top bar and the footer of the first screen, neither fetched ahead", () => {
    expect(words.LINK_APPLICATIONS).toBe("Applications");
    for (const f of ["app/TopBar.tsx", "app/page.tsx"]) expect(read(f), f).toMatch(/<Link href="\/applications" prefetch=\{false\}[^>]*>\s*\{LINK_APPLICATIONS\}/);
  });
});
