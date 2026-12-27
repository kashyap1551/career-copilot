import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { skills } from "@/fixtures/skills";
import { buildProfile, initialConfirm } from "@/lib/cv/profile";
import { fromCv } from "@/lib/engine/fromCv";
import { readCvRequestSchema } from "@/lib/schemas/cv";
import { readRequestSchema } from "@/lib/schemas/job";
import { saveProfile } from "@/lib/saved/saved";
import { MemoryStore } from "@/lib/saved/store";

// Step 9.3, stage 2.1 (docs/PLAN-9.3.md section 9 with amendments A8 to A11): the data-flow inventory, as tests. They describe main as it is on
// 2026-11-25, so they must pass at once; each is proved by a deliberate break (B2 to B6, B11 to B13 of the plan). A later change that adds a route,
// a storage key, a console line, a network call or a dependency fails here until the list below AND the privacy page are changed together, by hand.
//
// HAND-WORKED EXPECTATIONS (worked out from the greps of stage 2.0, BEFORE this file was run). The counting unit is code LINES; comment-only lines
// (starting with //, *, /* or {/*) are skipped. "Scope S" = app/** and lib/** (.ts and .tsx) minus lib/ai, lib/engine/eval*, lib/vocab.
//
//  I1   files named route.ts under app/api: exactly app/api/check/route.ts, app/api/cv/route.ts and app/api/read/route.ts (3; EC-3b added the check route).
//  I1b  code lines of lib/saved/** containing fetch, postJson, XMLHttpRequest or sendBeacon: 0.
//  I2   code lines containing `postJson(` in app/**: app/accessFetch.ts 1 (:94, the definition), app/CvBox.tsx 1 (:80), app/page.tsx 1 (:78), app/runCheck.ts 1 (EC-4b), no other file;
//       app/CvBox.tsx, app/page.tsx, app/CheckBox.tsx and app/runCheck.ts contain no `useEffect`, so nothing is sent from an effect.
//  I3   Scope S: `fetch(`, `globalThis.fetch`, `window.fetch`, `new Request(`, `XMLHttpRequest`, `sendBeacon`, `WebSocket`, `EventSource`, `<form`, `<img`,
//       `<iframe`, `<script`, `next/script`, `next/image`: 0 lines each. The bare word `fetch`: app/accessFetch.ts 2 lines (:97 the type, :101
//       `opts.fetch ?? fetch`) and no other file. `doFetch(`: 1 line (app/accessFetch.ts:102). `https?://` in code lines: 0. `href=` literals in
//       app/: exactly "/" and "/demo" (app/demo/layout.tsx:15 and app/DemoEntry.tsx:13), no `href={`. STAGE 2.3 (hand-updated): the /privacy page
//       and the footer link add three: app/page.tsx "/privacy" (the footer link), and app/privacy/page.tsx "/" (back to the app) and "/demo"
//       (the demo). STAGE 2.4 (hand-updated): the two notices at the send buttons link to /privacy in a new tab: app/CvBox.tsx gains ["/privacy"] and
//       app/page.tsx has "/privacy" twice (the footer link and the ad notice). The rule is a list PER FILE, which is stronger than the old flat list: {app/DemoEntry.tsx: ["/demo"], app/demo/layout.tsx:
//       ["/"], app/page.tsx: ["/privacy"], app/privacy/page.tsx: ["/", "/demo"]}. Any other href, anywhere, or any external address still fails. lib/cv/fileToText.ts holds `useWorkerFetch: false`
//       once and `useWasm: false` once.
//  I4   `console.` code lines in all of app/ and lib/: exactly 7 (EC-3b added app/api/check/route.ts: console.error("check: unexpected error in route")); the first six:
//         app/api/cv/route.ts:48      console.error("cv: unexpected error in route");
//         app/api/read/route.ts:54    console.error("read: unexpected error in route");
//         lib/ai/errors.ts:37         console.error(`${tag}: missing setting`);
//         lib/ai/errors.ts:46         console.error(`${tag}: the model's answer did not match the schema`);
//         lib/ai/errors.ts:56         console.error(`${tag}: AI service error, status ${code ?? "unknown"}`);
//         lib/ai/errors.ts:85         console.error(`${tag}: unexpected error`);
//       (line numbers are for the reader; the test compares file and text, so a moved line does not fail it, an added or changed one does.)
//  I5 (ST-8, hand-updated with the owner's approval): `localStorage` is now 1 line in app/theme.ts (the Light/Dark choice) and 1 line in
//       lib/privacy/messages.ts (the words of CLAIM_C18); the third storage key is "career-copilot.theme". Everything else below is unchanged.
//       Before ST-8:
//  I5   in all of app/ and lib/ code lines: `sessionStorage` 1 line in app/accessFetch.ts (:28) and 1 line in app/consent.ts (stage 2.4: the tick),
//       nowhere else; the only storage keys are "career-copilot.access-code" (accessFetch.ts) and "career-copilot.consent" (consent.ts); `indexedDB` 1 line in
//       lib/saved/idbStore.ts (:52) and nowhere else; `localStorage`, `document.cookie`, `cookies(`, `Set-Cookie`, `set-cookie`: 0.
//  I3 (ST-8, hand-updated with the owner's approval): the top bar (app/TopBar.tsx) links "/demo" and "/privacy"; the progress strip
//       (app/ProgressStrip.tsx) links the four sections of the same page: "#cv", "#job-ad", "#profile", "#report".
//  I3, I5, I6 (ST-8b, hand-updated with the owner's approval): app/layout.tsx puts ONE tiny script in the page head, which reads the kept Light/Dark
//       choice before the first paint. `<script` code lines: exactly 1, in app/layout.tsx (`next/script` stays 0). `localStorage`: 2 lines in
//       app/theme.ts (the page's store and the script's text). The keys are unchanged.
//  I6   package.json "dependencies" are exactly the 8 names @ai-sdk/groq, ai, mammoth, next, pdfjs-dist, react, react-dom, zod; no dependency or
//       devDependency name contains analytics, insights, posthog, plausible, gtag, mixpanel, amplitude, sentry, datadog, umami, hotjar, fullstory
//       or segment; code lines of app/: `next/script`, `<script`, `@vercel/`, `gtag(`: 0.
//  I7   code lines of app/** outside app/api that import from "@/lib/ai/": exactly 2, both accessMessages (app/AccessBox.tsx:12, app/accessFetch.ts:9);
//       code lines of app/** outside app/api matching @ai-sdk, `from "ai"`, groq.com or createGroq: 0.
//  I8   app/api/cv/route.ts has 0 code lines with readCache; code lines of app/api/** and lib/ai/**: 0 imports of fs, node:fs, fs/promises, child_process
//       or a database / storage client (prisma, mongoose, sqlite, redis, supabase, @vercel/kv, @vercel/blob, pg); the `node:` imports there are exactly
//       two, both node:crypto (lib/ai/accessCode.ts:1, lib/ai/readCache.ts:1).
//  I9   readRequestSchema.parse({ text: "  Contact jobs@example.org  " }).text is "Contact jobs@example.org" (trimmed, the address stays).
//  I9b  readCvRequestSchema.safeParse({ lines: ["Write to jane@example.org"] }) fails with exactly 1 issue, message
//       "Remove email addresses, phone numbers and links before sending."
//  S1b  a made-up 3-line CV; the reading names Excel on line 2 (quote "sales sheets in Excel"); fromCv gives 1 proposal (Excel, line 2, "named"); with
//       the default confirm and the real buildProfile and saveProfile into a MemoryStore, the one stored profile record, as JSON, contains the text
//       of line 2 and neither the text of line 1 nor of line 3.
//
//  I10  (A8, stage 2.3; stage 2.4 hand-updated) app/page.tsx has exactly TWO `href="/privacy"`: the footer link (inside the one <footer>, text
//       {LINK_PRIVACY}, outside every condition) and the ad notice link (text {LINK_PRIVACY_NOTICE}, target="_blank", rel="noopener noreferrer").
//       Both are <Link prefetch={false}> imported from next/link.
//
//  I11  (stage 2.3b) no save or delete function runs from an effect or while rendering. The five: saveProfile, saveJob, deleteProfile, deleteJob,
//       deleteAll. Counted by hand from `git grep -F "name("` (code lines of app/ and lib/), 2026-11-25:
//         definitions, all in lib/saved/saved.ts: saveProfile :39, saveJob :68, deleteJob :125, deleteProfile :136, deleteAll :146     = 5 lines
//         calls in app/SavedControls.tsx: deleteProfile :107 (in onDeleteProfile), saveProfile :181 (onSave), deleteAll :211 (onDeleteAll),
//                                         saveJob :276 (onSaveAd), deleteJob :328 (onDeleteAd)                                        = 5 lines
//         calls in lib/demo/start.ts: saveJob :29 (the demo saves its ten invented ads into a MemoryStore, never IndexedDB: tests S2, S3, V4) = 1 line
//         app/page.tsx: 0 calls (the first plan guessed it called them; it does not: SavedControls.tsx does).
//       Total 11 code lines in 3 files: {app/SavedControls.tsx: 5, lib/demo/start.ts: 1, lib/saved/saved.ts: 5}.
//       (i)  app/useSaved.ts has exactly one useEffect; its body calls loadProfile( and listJobs( (reads) and none of the five.
//       (ii) no useEffect body in any file of app/ contains any of the five (today only two files have an effect: app/useSaved.ts:40 and
//            app/demo/page.tsx:36; the demo's effect calls startDemo(), not the five by name; SavedControls.tsx and page.tsx have none).
//       (iii) the 11 lines above are the only calls and definitions; and in app/SavedControls.tsx each call sits inside its own click handler:
//            saveProfile in onSave, saveJob in onSaveAd, deleteProfile in onDeleteProfile, deleteJob in onDeleteAd, deleteAll in onDeleteAll.
//
//  CR-36 (the applications board and the LinkedIn link, hand-worked BEFORE the files existed): I3 ONE external address, in lib/shell/linkedin.ts (LinkedIn's
//       people search), and ONE `href={` in app/, in app/LinkedIn.tsx (a plain anchor the person must click; no request before it). New links:
//       "/applications" in app/TopBar.tsx and app/page.tsx, "/" in app/applications/page.tsx, "/demo/applications" in app/demo/page.tsx and "/demo" in
//       app/demo/applications/page.tsx. I11 a sixth write function, saveApplication: its definition in lib/saved/saved.ts and one call in
//       app/applications/LiveBoard.tsx (onSaveRow); deleteJob gains one call there (onDeleteAd). 11 lines + 3 = 14.
//
//  CR-42 (the "Send feedback" link, hand-worked BEFORE the file existed): I3 a second `href={` in app/, in app/SiteFooter.tsx (an email link; no https address, no
//       request, no script: the address is typed once, in lib/shell/feedback.ts, which has no `http`). Its address is not an `href="..."` literal, so the href list is unchanged.
//
//  CR-32 (the interview pack, approved plan docs/PLAN-INTERVIEW-PACK.md): I1 a fifth route, app/api/pack/route.ts. I2 one more `postJson(` line, in
//       app/pack.ts; no effect there or in app/PackView.tsx and app/PackBody.tsx. I3 the bare word `fetch` on 2 code lines of app/pack.ts (as in
//       app/bullets.ts); the notice link at the pack button: app/PackView.tsx "/privacy" once. I4 a ninth console line, app/api/pack/route.ts. I8 no cache.
//  CR-12 (step 8.3 merged, hand-worked from the 8.3 sources BEFORE this version was run; the plan's A9 foretold the two fetch rows):
//       I1: a fourth route, app/api/bullets/route.ts. I2: one more `postJson(` line, in app/bullets.ts, and neither it nor app/BulletsView.tsx has an effect.
//       I3: the bare word `fetch` also stands on 2 code lines of app/bullets.ts (the option type of makePost, and the line that hands opts.fetch to
//       fetchWithSignal) and on 2 of app/timedFetch.ts (its signature and its one return line). It sends nothing of its own: it is handed to postJson.
//       I4: an eighth console line, app/api/bullets/route.ts: console.error("bullets: unexpected error in route").
//       I8: the bullets route has no cache either.
//       I3 (CR-12 B2): the notice link at the bullets button: app/BulletsView.tsx "/privacy" once.
//
//  CR-54 (v2 behind a switch, hand-worked BEFORE the files existed): I1 a seventh route, app/api/v2/check/route.ts (answers 404 unless V2_ENABLED is "true"). I2 one more `postJson(` line, in app/v2/V2Live.tsx
//       (no effect there). I3 one more `href="/privacy"`, in app/v2/V2Live.tsx. I4 a tenth console line, in app/api/v2/check/route.ts (one line a check, no text of the CV or the ad). I6 a ninth dependency, the
//       official @openrouter/ai-sdk-provider (installed by the owner), imported by EXACTLY ONE file of app/ and lib/, lib/v2/live/openrouterModel.ts (I12); no hand-written network call, no address.
//
//  CR-56 (job links, hand-worked from the plan BEFORE the final files were run): I1 an eighth route, app/api/link/route.ts (POST { url } -> the text of one job page or one sentence; behind the access code; no AI). I2 one more `postJson(` line, in
//       app/linkRead.ts (one request, made only when the visitor presses "Read this link"; no effect there). I3 two more code lines with an address: lib/joblink/adapters.ts, the two documented job-API addresses (Greenhouse, Lever), and the bare word
//       `fetch` on 2 code lines of app/linkRead.ts (the option type and the line that hands it to postJson). I13 NEW: exactly ONE file of app/ and lib/ opens a connection to a site outside this server, lib/joblink/guardedGet.ts (3 import
//       lines: node:dns/promises, node:http, node:https), and its only caller is lib/joblink/readLink.ts. The guard (address, link and refused-site checks) is read by guardedGet.ts in that order before any request.
//
//  CR-132 and CR-133 (the night of 27 Dec 2026, hand-worked before the check): I3 only. The CV file check gets ways in, all same-origin pages of this app and followed only on a click:
//       app/v2/V2Live.tsx one more `href="/v2/ats"` (under the warning that a chosen PDF is read out of order).
//       CR-133: one each in app/TopBar.tsx (the menu), app/v2/Hero.tsx (the front page's third way in) and app/v2/ResultNav.tsx (the sidebar of a result, new tab).
//
// COUNTS: this file has 16 tests (I1, I1b, I2, I3, I4, I5, I6, I7, I8, I9, I9b, S1b, I10, I11, I12, I13).

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(join(root, dir))) {
    const rel = `${dir}/${name}`;
    if (statSync(join(root, rel)).isDirectory()) walk(rel, out);
    else out.push(rel);
  }
  return out;
}

const isSource = (f: string) => /\.(ts|tsx)$/.test(f);
const allSource = (): string[] => [...walk("app"), ...walk("lib")].filter(isSource);
const scopeS = (): string[] => allSource().filter((f) => !/^lib\/ai\//.test(f) && !/^lib\/engine\/eval/.test(f) && !/^lib\/vocab\//.test(f));

type Line = { file: string; no: number; text: string };
const isCommentOnly = (t: string) => t === "" || t.startsWith("//") || t.startsWith("*") || t.startsWith("/*") || t.startsWith("{/*");
function codeLines(files: string[]): Line[] {
  const out: Line[] = [];
  for (const file of files) {
    read(file)
      .split("\n")
      .forEach((raw, i) => {
        const text = raw.trim();
        if (!isCommentOnly(text)) out.push({ file, no: i + 1, text });
      });
  }
  return out;
}
const matching = (lines: Line[], re: RegExp) => lines.filter((l) => re.test(l.text));
const perFile = (lines: Line[]): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const l of lines) out[l.file] = (out[l.file] ?? 0) + 1;
  return out;
};
const where = (lines: Line[]) => lines.map((l) => `${l.file}:${l.no}: ${l.text}`);

describe("the data-flow inventory of main (PLAN-9.3 section 9, A8 to A11)", () => {
  it("I1: the API routes are exactly /api/bullets, /api/check, /api/cv, /api/link, /api/pack, /api/read, /api/v2/check, /api/v2/cv, /api/v2/interview, /api/v2/market/gap and /api/v2/market/skills", () => {
    const routes = walk("app/api").filter((f) => f.endsWith("/route.ts") || f.endsWith("/route.tsx"));
    expect(routes.sort()).toEqual(["app/api/bullets/route.ts", "app/api/check/route.ts", "app/api/cv/route.ts", "app/api/link/route.ts", "app/api/pack/route.ts", "app/api/read/route.ts", "app/api/v2/check/route.ts", "app/api/v2/cv/route.ts", "app/api/v2/interview/route.ts", "app/api/v2/market/gap/route.ts", "app/api/v2/market/skills/route.ts"]); // CR-90 (the owner's yes, 2026-12-13): interview prep's request, behind INTERVIEW_ENABLED (off: 404); CR-87 (the owner's yes, 2026-12-11): the market view's two requests, behind MARKET_ENABLED (off: 404); CR-56: the job link reader (behind the access code, no AI); CR-54: the v2 check, behind the switch V2_ENABLED (off: 404); CR-45: the v2 CV reading: the same CV, to the same AI service, behind the same doors (kill switch, access code, consent tick); no privacy sentence changes
  });

  it("I1b: nothing under lib/saved can send a request", () => {
    const files = walk("lib/saved").filter(isSource);
    expect(files.length).toBeGreaterThan(0);
    expect(where(matching(codeLines(files), /fetch|postJson|XMLHttpRequest|sendBeacon/))).toEqual([]);
  });

  it("I2: postJson( is defined in accessFetch.ts and called only by CvBox.tsx, page.tsx, runCheck.ts, bullets.ts, pack.ts and the market view's askMarket.ts, and no caller has an effect", () => {
    const lines = matching(codeLines(walk("app").filter(isSource)), /postJson\(/);
    expect(perFile(lines), where(lines).join("\n")).toEqual({ "app/CvBox.tsx": 1, "app/accessFetch.ts": 1, "app/bullets.ts": 1, "app/linkRead.ts": 1, "app/pack.ts": 1, "app/page.tsx": 1, "app/runCheck.ts": 1, "app/v2/V2Flow.tsx": 1, "app/v2/V2Live.tsx": 1, "app/v2/market/askMarket.ts": 1 }); // CR-45: /v2, the CV step of version 2; CR-54: the same page with the switch V2_ENABLED on (one request, POST /api/v2/check); CR-87: the market view's one helper, for both its requests
    for (const f of ["app/CvBox.tsx", "app/page.tsx", "app/CheckBox.tsx", "app/runCheck.ts", "app/bullets.ts", "app/BulletsView.tsx", "app/pack.ts", "app/PackView.tsx", "app/PackBody.tsx", "app/v2/V2Flow.tsx", "app/v2/V2Live.tsx", "app/linkRead.ts", "app/v2/market/askMarket.ts", "app/v2/market/AddToMarket.tsx", "app/v2/market/MarketView.tsx", "app/v2/AfterCheck.tsx"]) { // CR-101: AfterCheck asks through askMarket and has no effect either
      expect(where(matching(codeLines([f]), /useEffect/)), `${f} must not contain useEffect`).toEqual([]);
    }
  });

  it("I3: no network entry in app/ or lib/ except the one helper in app/accessFetch.ts, and no external address or form", () => {
    const code = codeLines(scopeS());
    expect(code.length).toBeGreaterThan(1000); // the scope really was read
    const zero = [
      /fetch\(/, /globalThis\.fetch/, /window\.fetch/, /new Request\(/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /EventSource/,
      /<form/, /<img/, /<iframe/, /next\/script/, /next\/image/,
    ];
    for (const re of zero) expect(where(matching(code, re)), `pattern ${re}`).toEqual([]);
    const outside = matching(code, /https?:\/\//); // CR-36: LinkedIn's people search, and nothing else
    expect(perFile(outside), where(outside).join("\n")).toEqual({ "lib/joblink/adapters.ts": 2, "lib/shell/footer.ts": 1, "lib/shell/linkedin.ts": 1 }); // CR-56: the two documented job-API addresses; CR-120: the footer's link to the project's page on the owner's site (a plain link, followed only on a click), and nothing else
    expect(outside.find((l) => l.file === "lib/shell/footer.ts")?.text).toContain('"https://chinmaykashyap.com/work/career-copilot"'); // CR-120
    expect(outside.find((l) => l.file === "lib/shell/linkedin.ts")?.text).toContain('"https://www.linkedin.com/search/results/people/?keywords="');
    expect(outside.filter((l) => l.file === "lib/joblink/adapters.ts").map((l) => l.text.match(/https:\/\/[^/`]+/)?.[0])).toEqual(["https://boards-api.greenhouse.io", "https://${api}"]); // Lever's host is built from two fixed names in the same file
    const scripts = matching(code, /<script/); // ST-8b: the theme script of the page head, and nothing else
    expect(perFile(scripts), where(scripts).join("\n")).toEqual({ "app/layout.tsx": 1 });

    const bare = matching(code, /\bfetch\b/);
    expect(perFile(bare), where(bare).join("\n")).toEqual({ "app/accessFetch.ts": 2, "app/bullets.ts": 2, "app/linkRead.ts": 2, "app/pack.ts": 2, "app/timedFetch.ts": 2 });
    const doFetch = matching(code, /doFetch\(/);
    expect(perFile(doFetch), where(doFetch).join("\n")).toEqual({ "app/accessFetch.ts": 1 });

    const appCode = codeLines(walk("app").filter(isSource));
    expect(perFile(matching(appCode, /href=\{/)), where(matching(appCode, /href=\{/)).join("\n")).toEqual({ "app/LinkedIn.tsx": 1, "app/MailtoText.tsx": 1, "app/SiteFooter.tsx": 2 }); // CR-127: the access sentence's mailto link moved from app/AccessBox.tsx to the one app/MailtoText.tsx (also used in the hero and the demo); CR-126: the access-code sentence's mailto link (href={ACCESS_CONTACT_HREF}, lib/shell/feedback.ts); CR-36; CR-42: the footer's "Send feedback" link (href={FEEDBACK_HREF}, lib/shell/feedback.ts); CR-120: and its "About this project" link (href={FOOTER_ABOUT_HREF}, lib/shell/footer.ts)
    const hrefs: Record<string, string[]> = {};
    for (const l of appCode) for (const m of l.text.matchAll(/href="([^"]*)"/g)) (hrefs[l.file] ??= []).push(m[1]);
    for (const k of Object.keys(hrefs)) hrefs[k].sort();
    expect(hrefs).toEqual({
      "app/DemoEntry.tsx": ["/demo"],
      "app/BackLink.tsx": ["/"], // CR-123: "Back to the app", the one back link of the pages that had none
      "app/demo/layout.tsx": ["/"],
      "app/CvBox.tsx": ["/privacy"],
      "app/CheckBox.tsx": ["/privacy"], // EC-4b: the notice link at the check button
      "app/BulletsView.tsx": ["/privacy"], // CR-12: the notice link at the bullets button
      "app/page.tsx": ["/applications", "/plans", "/privacy", "/privacy"], // CR-31: the footer link to the plans; CR-36: to the board
      "app/privacy/page.tsx": ["/", "/demo"],
      "app/privacy/v2/page.tsx": ["/", "/demo"], // CR-62: the page /privacy shows with the switch on; the same two links
      "app/plans/page.tsx": ["/", "/demo"], // CR-31: back to the app, and the demo
      "app/BundleOffer.tsx": ["/plans"], // CR-31: "See the plans", shown by the bundle button's note
      "app/PackView.tsx": ["/privacy"], // CR-32: the notice link at the interview pack button
      "app/TopBar.tsx": ["/applications", "/demo", "/privacy", "/v2/ats", "/v2/market"], // ST-8; CR-36: the board; CR-88: the market view, only with its switch on
      "app/applications/page.tsx": ["/"], // CR-36: back to the app
      "app/demo/page.tsx": ["/demo/applications"], // CR-36: the demo's board
      "app/demo/applications/page.tsx": ["/demo"],
      "app/v2/AfterCheck.tsx": ["/privacy", "/v2/ats"], // CR-101: the notice link by the tick under a result, and the link to the CV file check (only with its switch on)
      "app/v2/DemoSplit.tsx": ["/"], // CR-73: "Check your own CV" at the end of a result of the demo (no prefetch)
      "app/ProgressStrip.tsx": ["#cv", "#job-ad", "#profile", "#report"], // ST-8: sections of the same page
      "app/v2/V2Flow.tsx": ["/privacy"], // CR-45: the notice link at the send button of /v2, as in CvBox
      "app/v2/Hero.tsx": ["/demo", "/v2/ats"], // CR-66: "Try the demo" on the top of "/" (our own page, no prefetch)
      "app/v2/ResultNav.tsx": ["/privacy", "/v2/ats"], // CR-65: Privacy in the sidebar of the result (a new tab, no prefetch)
      "app/v2/SiteSections.tsx": ["/privacy"], // CR-69: the link in "Your CV stays yours" (a new tab, no prefetch)
      "app/v2/V2Live.tsx": ["/privacy", "/v2/ats"], // CR-54: the notice link at "Check my fit" (the switch on)
      "app/v2/ats/AtsCheck.tsx": ["/v2"], // CR-108: "Back to the app" on the CV file check page, a plain link inside the site (no data leaves)
      "app/v2/market/AddToMarket.tsx": ["/v2/market"], // CR-87: "See Market view", after an ad was added (no prefetch)
      "app/v2/market/MarketView.tsx": ["/", "/privacy"], // CR-87: "Check a job ad" when it is empty, and the notice link at the tick (a new tab, no prefetch)
    });

    const pdf = read("lib/cv/fileToText.ts");
    expect(pdf.split("useWorkerFetch: false").length - 1).toBe(1);
    expect(pdf.split("useWasm: false").length - 1).toBe(1);
  });

  it("I4: console is used in exactly 13 places, each with a fixed text", () => {
    const found = matching(codeLines(allSource()), /\bconsole\./)
      .map((l) => ({ file: l.file, text: l.text }))
      .sort((a, b) => (a.file + a.text).localeCompare(b.file + b.text));
    const expected = [
      { file: "app/api/bullets/route.ts", text: 'console.error("bullets: unexpected error in route");' },
      { file: "app/api/check/route.ts", text: 'console.error("check: unexpected error in route");' },
      { file: "app/api/cv/route.ts", text: 'console.error("cv: unexpected error in route");' },
      { file: "app/api/pack/route.ts", text: 'console.error("pack: unexpected error in route");' },
      { file: "app/api/read/route.ts", text: 'console.error("read: unexpected error in route");' },
      { file: "app/api/v2/check/route.ts", text: "log: (line) => console.log(line)," }, // CR-54: ONE line a check (calls, tokens, an estimate in dollars, or the status of a failed call), built in lib/v2/live/handler.ts: never a word of the CV or the ad
      { file: "app/api/v2/interview/route.ts", text: "log: (line) => console.log(line)," }, // CR-90 (the owner's yes): the same line
      { file: "app/api/v2/market/gap/route.ts", text: "log: (line) => console.log(line)," }, // CR-87: ONE line an AI call (step, model, tokens, cost, time), built field by field in lib/v2/ai/aiLog.ts: never a word of the CV or the ad
      { file: "app/api/v2/market/skills/route.ts", text: "log: (line) => console.log(line)," }, // CR-87: the same line
      { file: "lib/ai/errors.ts", text: "console.error(`${tag}: AI service error, status ${code ?? \"unknown\"}${why}`);" }, // CR-33: for the pack, the service's error type and code
      { file: "lib/ai/errors.ts", text: "console.error(`${tag}: missing setting`);" },
      { file: "lib/ai/errors.ts", text: "console.error(`${tag}: the model's answer did not match the schema`);" },
      { file: "lib/ai/errors.ts", text: "console.error(`${tag}: unexpected error`);" },
    ].sort((a, b) => (a.file + a.text).localeCompare(b.file + b.text));
    expect(found).toEqual(expected);
    expect(found.length).toBe(13);
  });

  it("I5: browser storage is touched in exactly the known places, and there are no cookies", () => {
    const code = codeLines(allSource());
    const session = matching(code, /sessionStorage/);
    expect(perFile(session), where(session).join("\n")).toEqual({ "app/accessFetch.ts": 1, "app/consent.ts": 1 });
    const keys = code.flatMap((l) => [...l.text.matchAll(/"(career-copilot\.[a-z-]+)"/g)].map((m) => m[1])).sort();
    expect(keys).toEqual(["career-copilot.access-code", "career-copilot.consent", "career-copilot.market", "career-copilot.theme"]); // CR-87: the market view, kept in this browser
    const idb = matching(code, /indexedDB/);
    expect(perFile(idb), where(idb).join("\n")).toEqual({ "lib/saved/idbStore.ts": 1 });
    const local = matching(code, /localStorage/); // ST-8: the theme choice, and the sentence of the privacy page about it
    expect(perFile(local), where(local).join("\n")).toEqual({ "app/theme.ts": 2, "app/v2/market/browserStore.ts": 1, "lib/privacy/messages.ts": 1, "lib/privacy/messagesMarket.ts": 1 }); // CR-87; CR-94 (the owner's yes, 2026-12-14): the privacy page's sentence PM1 names it
    for (const re of [/document\.cookie/, /cookies\(/, /Set-Cookie/, /set-cookie/]) {
      expect(where(matching(code, re)), `pattern ${re}`).toEqual([]);
    }
  });

  it("I12 (CR-54): the OpenRouter package is imported by exactly one file of app/ and lib/, which makes no network call of its own", () => {
    const code = codeLines(allSource());
    const imports = matching(code, /@openrouter\//);
    expect(perFile(imports), where(imports).join("\n")).toEqual({ "lib/v2/live/openrouterModel.ts": 1 });
    expect(imports[0].text).toBe('import { createOpenRouter, type OpenRouterProviderSettings } from "@openrouter/ai-sdk-provider";');
    expect(perFile(matching(code, /createOpenRouter\(/)), "one provider is made").toEqual({ "lib/v2/live/openrouterModel.ts": 1 });
    const file = read("lib/v2/live/openrouterModel.ts");
    for (const re of [/\bfetch\b/, /XMLHttpRequest/, /WebSocket/, /https?:\/\//]) expect(re.test(file.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n")), `${re} in openrouterModel.ts`).toBe(false);
    expect(file).toContain("PROVIDER_OPTIONS"); // every request carries the three provider options
  });

  it("I13 (CR-56): exactly ONE file of app/ and lib/ opens a connection to a site outside this server: lib/joblink/guardedGet.ts, which holds the guard and has one caller", () => {
    const code = codeLines(allSource());
    const net = matching(code, /from\s+["'](node:)?(http|https|http2|net|tls|dns|dns\/promises|dgram|undici)["']|require\(\s*["'](node:)?(http|https|http2|net|tls|dns|dgram)/);
    expect(perFile(net), where(net).join("\n")).toEqual({ "lib/joblink/guardedGet.ts": 3 });
    for (const re of [/\bfetch\(/, /new Request\(/, /XMLHttpRequest/, /WebSocket/, /EventSource/, /sendBeacon/, /\.connect\(/, /\bundici\b/]) {
      expect(where(matching(code, re)), `pattern ${re} (all of app/ and lib/, lib/ai included)`).toEqual([]);
    }
    // its only caller; the real transport is named in two files only
    const users = matching(code, /from\s+["'][^"']*guardedGet["']/);
    expect(perFile(users), where(users).join("\n")).toEqual({ "lib/joblink/readLink.ts": 1 });
    expect(perFile(matching(code, /\bnodeTransport\b/))).toEqual({ "lib/joblink/guardedGet.ts": 2, "lib/joblink/readLink.ts": 2 });
    // the guard runs, in this order, before the request: the link check, the refused-site check, the address check, then the connection
    const file = read("lib/joblink/guardedGet.ts");
    const at = (needle: string) => {
      const i = file.indexOf(needle);
      expect(i, needle).toBeGreaterThan(0);
      return i;
    };
    expect(at("checkLinkUrl(next)")).toBeLessThan(at("isBlockedSite(url.hostname)"));
    expect(at("isBlockedSite(url.hostname)")).toBeLessThan(at("transport.lookup(url.hostname)"));
    expect(at("transport.lookup(url.hostname)")).toBeLessThan(at("isPublicAddress(r.address)"));
    expect(at("isPublicAddress(r.address)")).toBeLessThan(at("transport.request({"));
    expect(at("address: found[0].address")).toBeGreaterThan(at("transport.request({"));
  });

  it("I6: the 10 dependencies are exactly the known ones, none looks like analytics, and the app has no script or tracking call", () => {
    const pkg = JSON.parse(read("package.json")) as { dependencies: Record<string, string>; devDependencies: Record<string, string> };
    expect(Object.keys(pkg.dependencies).sort()).toEqual(["@ai-sdk/groq", "@anthropic-ai/sdk", "@openrouter/ai-sdk-provider", "ai", "mammoth", "next", "pdfjs-dist", "react", "react-dom", "zod"]);
    const banned = /analytics|insights|posthog|plausible|gtag|mixpanel|amplitude|sentry|datadog|umami|hotjar|fullstory|segment/i;
    const names = [...Object.keys(pkg.dependencies), ...Object.keys(pkg.devDependencies)];
    expect(names.filter((n) => banned.test(n))).toEqual([]);
    const appCode = codeLines(walk("app").filter(isSource));
    for (const re of [/next\/script/, /@vercel\//, /gtag\(/]) expect(where(matching(appCode, re)), `pattern ${re}`).toEqual([]);
    expect(perFile(matching(appCode, /<script/))).toEqual({ "app/layout.tsx": 1 }); // ST-8b: the theme script of the page head
  });

  it("I7: outside app/api, the app imports only the access constants from lib/ai, and never the AI library or a Groq address", () => {
    const outside = codeLines(walk("app").filter((f) => isSource(f) && !f.startsWith("app/api/")));
    const imports = matching(outside, /from\s+"@\/lib\/ai\//);
    expect(where(imports).length).toBe(2);
    expect(imports.map((l) => l.file).sort()).toEqual(["app/AccessBox.tsx", "app/accessFetch.ts"]);
    for (const l of imports) expect(l.text, `${l.file}:${l.no}`).toContain("@/lib/ai/accessMessages");
    expect(where(matching(outside, /@ai-sdk|from\s+"ai"|groq\.com|createGroq/))).toEqual([]);
  });

  it("I8: the CV, check and bullets routes have no cache, and the server code writes no file and uses no database", () => {
    expect(where(matching(codeLines(["app/api/cv/route.ts"]), /readCache/))).toEqual([]);
    expect(where(matching(codeLines(["app/api/check/route.ts"]), /readCache/))).toEqual([]); // EC-3b: the check route has no cache either
    expect(where(matching(codeLines(["app/api/bullets/route.ts"]), /readCache/))).toEqual([]); // CR-12: nor the bullets route
    expect(where(matching(codeLines(["app/api/pack/route.ts"]), /readCache/))).toEqual([]); // CR-32: nor the interview pack route
    const server = codeLines([...walk("app/api"), ...walk("lib/ai")].filter(isSource));
    const storage = /from\s+["'](node:)?(fs|fs\/promises|child_process)["']|from\s+["'](prisma|@prisma\/client|mongoose|better-sqlite3|sqlite3?|redis|ioredis|@supabase\/supabase-js|@vercel\/kv|@vercel\/blob|pg)["']|require\(/;
    expect(where(matching(server, storage))).toEqual([]);
    const nodeImports = matching(server, /from\s+["']node:/);
    expect(nodeImports.map((l) => l.file).sort()).toEqual(["lib/ai/accessCode.ts", "lib/ai/readCache.ts"]);
    for (const l of nodeImports) expect(l.text).toContain('"node:crypto"');
  });

  it("I9: an ad is sent as pasted: only the outer spaces go, an email address in it stays", () => {
    const parsed = readRequestSchema.parse({ text: "  Contact jobs@example.org  " });
    expect(parsed.text).toBe("Contact jobs@example.org");
  });

  it("I9b: a CV line that still holds an email address is refused with the one plain message", () => {
    const r = readCvRequestSchema.safeParse({ lines: ["Write to jane@example.org"] });
    expect(r.success).toBe(false);
    if (r.success) return;
    expect(r.error.issues.length).toBe(1);
    expect(r.error.issues[0].message).toBe("Remove email addresses, phone numbers and links before sending.");
  });

  it("S1b: a saved profile holds the line that shows a kept skill, not the other lines of the CV", async () => {
    const lines = ["Managed the stockroom for a bakery", "Built weekly sales sheets in Excel", "Greeted customers at the counter"];
    const result = fromCv({ skills: [{ name: "Excel", line: 2, quote: "sales sheets in Excel" }] }, lines, skills);
    expect(result.skills.length).toBe(1);
    expect(result.skills[0].line).toBe(2);
    expect(result.skills[0].label).toBe("named");
    expect(result.skills[0].listed).toBe(true);

    const built = buildProfile(lines, result.skills, initialConfirm(result.skills), skills);
    const store = new MemoryStore();
    const stamps = { vocabularyHash: "test-vocabulary", readingVersion: "test-reading", adRequestHash: "test-request" };
    const saved = await saveProfile({ store, stamps }, built);
    expect(saved).toEqual({ ok: true });

    const records = await store.list("profile");
    expect(records.length).toBe(1);
    const json = JSON.stringify(records[0].value);
    expect(json).toContain("Built weekly sales sheets in Excel");
    expect(json).not.toContain("Managed the stockroom for a bakery");
    expect(json).not.toContain("Greeted customers at the counter");
  });

  it("I10: the first screen has the footer link to /privacy outside every condition, and one more in the ad notice", () => {
    const page = read("app/page.tsx");
    expect(page.split('href="/privacy"').length - 1).toBe(2);
    expect(page.split("<footer").length - 1).toBe(1);
    expect(page).toContain('import Link from "next/link"');
    const links = [...page.matchAll(/<Link\b[^>]*?href="\/privacy"[\s\S]*?<\/Link>/g)].map((m) => m[0]);
    expect(links.length).toBe(2);
    const footer = links.find((l) => l.includes("{LINK_PRIVACY}"));
    const notice = links.find((l) => l.includes("{LINK_PRIVACY_NOTICE}"));
    expect(footer, "the footer link").toBeDefined();
    expect(notice, "the notice link").toBeDefined();
    expect(footer).toContain("prefetch={false}");
    expect(footer).not.toContain("target=");
    expect(notice).toContain("prefetch={false}");
    expect(notice).toContain('target="_blank"');
    expect(notice).toContain('rel="noopener noreferrer"');
    const lines = page.split("\n");
    const at = lines.findIndex((l) => l.includes("{LINK_PRIVACY}"));
    expect(at).toBeGreaterThan(0);
    const footerAt = lines.findIndex((l) => l.includes("<footer"));
    expect(footerAt).toBeGreaterThan(0);
    expect(footerAt).toBeLessThan(at);
    const previous = lines.slice(0, footerAt).reverse().find((l) => l.trim() !== "") ?? "";
    expect(previous).not.toMatch(/&&\s*\(?\s*$|\?\s*\(?\s*$/);
  });

  it("I11: no save or delete function runs from an effect or while rendering; each is called only from its own click handler", () => {
    const FIVE = ["saveProfile", "saveJob", "deleteProfile", "deleteJob", "deleteAll", "saveApplication"]; // six since CR-36
    const calls = (src: string, name: string) => src.split(`${name}(`).length - 1;

    // The body of every useEffect( ... ) in a file: from the first "{" after "useEffect(" to its matching "}".
    const effectBodies = (src: string): string[] => {
      const out: string[] = [];
      let from = 0;
      for (;;) {
        const at = src.indexOf("useEffect(", from);
        if (at < 0) break;
        const open = src.indexOf("{", at);
        let depth = 0;
        let end = open;
        for (let i = open; i < src.length; i++) {
          if (src[i] === "{") depth++;
          else if (src[i] === "}" && --depth === 0) {
            end = i;
            break;
          }
        }
        out.push(src.slice(open, end + 1));
        from = end;
      }
      return out;
    };
    const stripComments = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");

    // (i)
    const useSaved = stripComments(read("app/useSaved.ts"));
    const own = effectBodies(useSaved);
    expect(own.length).toBe(1);
    expect(calls(own[0], "loadProfile")).toBe(1);
    expect(calls(own[0], "listJobs")).toBe(1);
    for (const f of FIVE) expect(calls(own[0], f), `useSaved.ts effect must not call ${f}(`).toBe(0);

    // (ii)
    for (const file of walk("app").filter(isSource)) {
      for (const body of effectBodies(stripComments(read(file)))) {
        for (const f of FIVE) expect(calls(body, f), `${file}: an effect must not call ${f}(`).toBe(0);
      }
    }

    // (iii)
    const found = codeLines(allSource()).filter((l) => FIVE.some((f) => l.text.includes(`${f}(`)));
    expect(perFile(found), where(found).join("\n")).toEqual({ "app/SavedControls.tsx": 5, "app/applications/LiveBoard.tsx": 2, "lib/demo/start.ts": 1, "lib/saved/saved.ts": 6 });
    expect(found.filter((l) => l.file === "lib/demo/start.ts").map((l) => l.text.includes("saveJob("))).toEqual([true]);
    const HANDLER: Record<string, string> = { saveProfile: "onSave", saveJob: "onSaveAd", deleteProfile: "onDeleteProfile", deleteJob: "onDeleteAd", deleteAll: "onDeleteAll", saveApplication: "onSaveRow" };
    for (const l of found.filter((x) => x.file === "app/SavedControls.tsx" || x.file === "app/applications/LiveBoard.tsx")) {
      const lines = read(l.file).split("\n");
      const name = FIVE.find((f) => l.text.includes(`${f}(`)) as string;
      let enclosing = "";
      for (let i = l.no - 1; i >= 0; i--) {
        const m = lines[i].match(/^\s*(?:async )?function (\w+)/);
        if (m) {
          enclosing = m[1];
          break;
        }
      }
      expect(enclosing, `${name}( at ${l.file}:${l.no} is inside ${enclosing}`).toBe(HANDLER[name]);
    }
  });
});
