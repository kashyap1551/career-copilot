import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { screens, type Screen } from "./approveSheet/screens";

// npm run approve-sheet (CR-83): writes private/approve.html, one file with every DRAFT row of docs/WORDS-TO-APPROVE.md, each where a visitor meets it with the sentence before and after it in grey, for the owner to
// approve or change; at the end the questions of private/CASE-STUDY-SITE.md (its top block) if the file is there. The file is not committed (git ignores private/) and asks for nothing outside itself. The method is that of
// the owner's site repo (scripts/approve-sheet.ts). No AI, no network.

export type Row = { n: number; no: string; sentences: string[]; where: string; bullet: boolean };
export type Item = Row & { group: string; before: string; after: string };
export type Question = { n: number; text: string; changes: string };

const DEMO = "The demo";
const RESULT = "A result";
const FAILS = "When a check fails";
const LONGER = "Longer texts";
const ASKED = "Questions";
/** The groups that are a screen of the app; the others are groups of words. */
const SCREEN_GROUPS = [DEMO, RESULT, FAILS];
const GROUPS = [DEMO, RESULT, FAILS, LONGER];

export const escapeHtml = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

const unlink = (text: string) => text.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replaceAll("`", "");
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** The words approved on record: docs/v2/GO-LIVE-WORDING.md and docs/v2/DRAFT-SENTENCES.md, the rows whose last cell says APPROVED or existing. */
export function approvedWords(files = ["docs/v2/GO-LIVE-WORDING.md", "docs/v2/DRAFT-SENTENCES.md"]): string[] {
  return files.flatMap((file) =>
    readFileSync(file, "utf8")
      .split("\n")
      .filter((line) => line.startsWith("|"))
      .map((line) => line.slice(1, -1).split("|").map((cell) => cell.trim()))
      .filter((cells) => /^(APPROVED|existing)/.test(cells.at(-1)!))
      .flatMap((cells) => cells.slice(0, -1)),
  );
}

/**
 * The DRAFT rows of the list: the table rows (rows of one number, like L32's three sentences, stand together) and the bullets under "Also waiting: longer texts". A row whose words are approved on record is not DRAFT.
 */
export function draftRows(list: string, approved: string[] = approvedWords()): Row[] {
  const known = new Set(approved);
  const rows = new Map<number, Row>();
  for (const line of list.split("\n")) {
    const table = /^\| L(\d+) \|/.exec(line);
    const bullet = /^- \*\*L(\d+)\*\*,? ?(.*)$/.exec(line);
    if (table) {
      const [, , words, where] = line.split(/(?<!\\)\|/).map((cell) => cell.trim().replaceAll("\\|", "|"));
      if (known.has(words)) continue;
      const n = Number(table[1]);
      const row = rows.get(n) ?? { n, no: `L${n}`, sentences: [], where: capital(unlink(where)), bullet: false };
      row.sentences.push(words);
      rows.set(n, row);
    } else if (bullet) {
      const n = Number(bullet[1]);
      const rest = unlink(bullet[2]);
      const quote = /: "(.*?)"/.exec(rest);
      const text = quote ? quote[1] : rest.replace(/\.? ?$/, ".").replace(/^, /, "");
      if (known.has(text)) continue;
      rows.set(n, { n, no: `L${n}`, sentences: [text], where: capital(quote ? rest.slice(0, rest.indexOf(": \"")) : "a longer text: read it where it stands"), bullet: true });
    }
  }
  return [...rows.values()].sort((a, b) => a.n - b.n);
}

/** The questions: the numbered lines of the first block of lines that begin with ">" in the case study file, each as its question and what it changes. */
export function questionsOf(caseStudy: string): Question[] {
  return caseStudy
    .split("\n")
    .map((line) => /^> (\d+)\. (.*)$/.exec(line))
    .filter((m): m is RegExpExecArray => m !== null)
    .map((m) => {
      const at = m[2].indexOf(" Changes: ");
      return { n: Number(m[1]), text: (at === -1 ? m[2] : m[2].slice(0, at)).trim(), changes: at === -1 ? "" : m[2].slice(at + " Changes: ".length).trim() };
    });
}

/** A DRAFT sentence as a pattern for what the screens draw: numbers, {n}, {m} and a quoted example stand for any. */
function pattern(sentence: string): RegExp {
  const parts = sentence.split(/(\{[nm]\}|\d+|“[^”]*”)/);
  const body = parts.map((part, i) => (i % 2 === 0 ? part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : part.startsWith("“") ? "“[^”]*”" : "\\d+")).join("");
  return new RegExp(`^${body}${sentence.includes("{") ? "" : "$"}`);
}

function place(rows: Row[], shown: Screen[]): Item[] {
  return rows.map((row) => {
    if (row.bullet) return { ...row, group: LONGER, before: "", after: "" };
    const found = (text: string) => {
      const re = pattern(text);
      for (const screen of shown) {
        const at = screen.visible.findIndex((line) => re.test(line));
        if (at !== -1) return { screen, at };
        if (screen.aloud.some((line) => re.test(line))) return { screen, at: -1 };
      }
      return null;
    };
    const first = found(row.sentences[0]);
    const last = found(row.sentences.at(-1)!);
    if (first) return { ...row, group: first.screen.group, before: first.at > 0 ? first.screen.visible[first.at - 1] : "", after: last && last.screen === first.screen && last.at !== -1 && last.at + 1 < last.screen.visible.length ? last.screen.visible[last.at + 1] : "" };
    if (/^step 2\b/i.test(row.where)) return { ...row, group: FAILS, before: "", after: "" };
    if (/under that button/i.test(row.where)) return { ...row, group: DEMO, before: "", after: "" }; // CR-120: L38 (the access sentence) was replaced on the page by L54; the old sentence is no longer on the demo screen, and this record of it stays
    if (/^under\b/i.test(row.where)) return { ...row, group: RESULT, before: "", after: "" }; // CR-106 and CR-107: a sentence that stands under something in a result (the counts, a question, a hint): no demo screen shows it
    throw new Error(`the sheet cannot show where ${row.no} stands: it is on no screen the sheet draws and it is not a longer text`);
  });
}

const STYLE = `
:root{color-scheme:light dark;--bg:#fafaf7;--text:#161a18;--muted:#6b726e;--line:#d6d9d4;--card:#fff;--accent:#0a7d5c;--ok:#e3f3ec;--edit:#fdf0d8}
@media (prefers-color-scheme:dark){:root{--bg:#0d0f0e;--text:#ecefe9;--muted:#98a09b;--line:#2c322f;--card:#151917;--accent:#37e0b0;--ok:#12332a;--edit:#3a2e12}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:17px/1.5 system-ui,sans-serif;padding-bottom:8rem}
header,main{max-width:46rem;margin:0 auto;padding:0 1rem}
h1{font-size:1.6rem;margin:1.5rem 0 .5rem}
h2{font-size:1.25rem;margin:0}
.group{margin-top:2.5rem}
.head{display:flex;flex-wrap:wrap;gap:.75rem;align-items:center;justify-content:space-between;position:sticky;top:0;background:var(--bg);padding:.75rem 0;border-bottom:1px solid var(--line);z-index:1}
ol{list-style:none;padding:0;margin:1rem 0 0}
.row{background:var(--card);border:1px solid var(--line);border-left-width:6px;border-radius:8px;padding:.75rem 1rem;margin-bottom:.75rem}
.row[data-state=a]{border-left-color:var(--accent);background:var(--ok)}
.row[data-state=c]{border-left-color:#d99a1a;background:var(--edit)}
.ctx{color:var(--muted);font-size:.9rem;margin:0}
.sentence{font-size:1.1rem;margin:.35rem 0;font-weight:600}
.where{color:var(--muted);font-size:.85rem;margin:.25rem 0 .5rem}
.buttons{display:flex;gap:.5rem}
button{font:inherit;min-height:44px;padding:.4rem 1rem;border-radius:8px;border:1px solid var(--accent);background:transparent;color:var(--text);cursor:pointer}
button[aria-pressed=true]{background:var(--accent);color:var(--bg);font-weight:600}
button:disabled{opacity:.45;cursor:default}
button:focus-visible,textarea:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
textarea{width:100%;min-height:5rem;margin-top:.5rem;font:inherit;padding:.5rem;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--text)}
.answer textarea{min-height:3rem}
.change label,.answer label{display:block;margin-top:.5rem;font-size:.9rem;color:var(--muted)}
.bar{position:fixed;left:0;right:0;bottom:0;background:var(--card);border-top:2px solid var(--accent);padding:.6rem 1rem;z-index:2}
.bar>div{max-width:46rem;margin:0 auto;display:flex;flex-wrap:wrap;gap:.5rem 1rem;align-items:center}
#count{font-weight:700;margin:0;flex:1 1 14rem}
#message{margin:.25rem auto 0;max-width:46rem}
#out{max-width:46rem;margin:.4rem auto 0;display:block;min-height:3.5rem}
#out[hidden]{display:none}
#dropped{background:var(--edit);padding:.5rem .75rem;border-radius:8px}
@media (max-width:30rem){.buttons button{flex:1}}
`;

type Options = { approved?: string[]; questions?: string };

/** The sheet, and the rows on it. `list` is the word list; the tests pass a made-up one, a list of approved words and the questions' text. */
export async function buildSheet(list = readFileSync("docs/WORDS-TO-APPROVE.md", "utf8"), options: Options = {}): Promise<{ html: string; items: Item[]; questions: Question[] }> {
  const items = place(draftRows(list, options.approved), await screens());
  const questions = questionsOf(options.questions ?? "");
  const words = items.reduce((sum, row) => sum + row.sentences.join(" ").split(/\s+/).length, 0);
  const groups = GROUPS.filter((group) => items.some((row) => row.group === group));
  const item = (row: Item) => `<li class="row" data-row="${row.n}" data-group="${escapeHtml(row.group)}">
${row.before ? `<p class="ctx">${escapeHtml(row.before)}</p>` : ""}${row.sentences.map((s) => `<p class="sentence">${escapeHtml(s)}</p>`).join("\n")}
${row.after ? `<p class="ctx">${escapeHtml(row.after)}</p>` : ""}<p class="where">No. ${row.n} (${row.no}). ${escapeHtml(row.where)}.</p>
<div class="buttons"><button type="button" data-act="a" aria-pressed="false">Approve</button><button type="button" data-act="c" aria-pressed="false">Change</button></div>
<div class="change" hidden><label>Your own words for No. ${row.n}<textarea rows="3"></textarea></label></div>
</li>`;
  const section = (group: string) => {
    const mine = items.filter((row) => row.group === group);
    return `<section class="group"><div class="head"><h2>${escapeHtml(group)} (${mine.length})</h2><button type="button" data-all="${escapeHtml(group)}">Approve all ${mine.length} on this ${SCREEN_GROUPS.includes(group) ? "page" : "group"}</button></div>
<ol>
${mine.map(item).join("\n")}
</ol></section>`;
  };
  const asked = (q: Question) => `<li class="row" data-q="${q.n}" data-group="${ASKED}">
<p class="sentence">${escapeHtml(q.text)}</p>
${q.changes ? `<p class="ctx">Changes: ${escapeHtml(q.changes)}</p>` : ""}<div class="answer"><label>Your answer to Q${q.n}<textarea rows="2"></textarea></label></div>
</li>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>Approve the words</title><style>${STYLE}</style></head>
<body>
<header><h1>Approve the words of Career Co-pilot</h1>
<p>${items.length ? `${items.length} rows, about ${Math.max(1, Math.ceil(words / 200))} minutes to read. Each stands where a visitor meets it, with the sentence before and after it in grey. Press Approve, or Change and write your own words. Your ticks stay in this browser, so you can stop and come back.` : "No sentence is waiting for approval."}${questions.length ? ` At the end, ${questions.length} questions for you.` : ""}</p>
<noscript><p>This sheet needs JavaScript to tick.</p></noscript>
<p id="dropped" role="status" hidden></p></header>
<main>
${groups.map(section).join("\n")}
${questions.length ? `<section class="group"><div class="head"><h2>${ASKED} (${questions.length})</h2></div>\n<ol>\n${questions.map(asked).join("\n")}\n</ol></section>` : ""}
</main>
<div class="bar"><div><p id="count">${items.length} left</p><button type="button" id="copy" disabled>Copy for the reviewer</button><button type="button" id="reset">Start over</button></div>
<p id="message" role="status"></p><textarea id="out" readonly hidden aria-label="The line for the reviewer"></textarea></div>
<script>
${readFileSync("scripts/approveSheet/client.js", "utf8")}
</script>
</body></html>
`;
  return { html, items, questions };
}

if (process.argv[1]?.endsWith("approveSheet.ts")) {
  const study = "private/CASE-STUDY-SITE.md";
  buildSheet(undefined, { questions: existsSync(study) ? readFileSync(study, "utf8") : "" }).then(
    (sheet) => {
      mkdirSync("private", { recursive: true });
      writeFileSync("private/approve.html", sheet.html);
      console.log(`private/approve.html written: ${sheet.items.length} rows in ${new Set(sheet.items.map((r) => r.group)).size} groups, ${sheet.questions.length} questions`);
    },
    (error) => {
      console.error((error as Error).message);
      process.exit(1);
    },
  );
}
