// CR-89: the seven checks of a CV file. Plain code: no AI, no network, nothing stored. Each result is a fact about what was read, in the words of ./wording; where code cannot tell, it says
// "look at this" or "not checked", never a guess dressed as a result.

import { findContactDetails } from "../../cv/redact";
import { tidyText } from "../../cv/fileToText";
import type { AtsReport, Check, CheckId, PdfDoc, PdfItem, PdfPage, Status } from "./types";
import * as W from "./wording";

const said = (id: CheckId, status: Status, words: string, fix: string | null = null, found: string[] = []): Check => ({
  id,
  status,
  said: words,
  found,
  fix: status === "pass" || status === "skipped" ? null : fix,
});

const RANK: Record<Status, number> = { skipped: 0, pass: 1, look: 2, problem: 3 };

// the text in the file's own order, as the CV step of the app reads it
export const textOf = (doc: PdfDoc): string => tidyText(doc.pages.map((p) => p.items.map((i) => i.str + (i.eol ? "\n" : "")).join("")).join("\n"));

const inkOf = (page: PdfPage): number => page.items.reduce((n, i) => n + i.str.replace(/\s/g, "").length, 0);

// ---- lines on the page --------------------------------------------------------------------------------------------------------------------------------

// pieces of text that stand together on one line of the page. at: the place of its first piece in the file's order. row: which line of the page.
type Segment = { text: string; x0: number; x1: number; y: number; size: number; at: number; row: number };

function segmentsOf(page: PdfPage): Segment[] {
  const rows: { y: number; size: number; items: (PdfItem & { at: number })[] }[] = [];
  page.items.forEach((item, at) => {
    if (item.str.trim() === "") return;
    const row = rows.find((r) => Math.abs(r.y - item.y) <= 0.4 * Math.max(r.size, item.size));
    if (row) {
      row.items.push({ ...item, at });
      row.size = Math.max(row.size, item.size);
    } else rows.push({ y: item.y, size: item.size, items: [{ ...item, at }] });
  });

  const segments: Segment[] = [];
  rows.forEach((row, r) => {
    let open: Segment | null = null;
    for (const item of [...row.items].sort((a, b) => a.x - b.x)) {
      const gap = open ? item.x - open.x1 : 0;
      if (open && gap <= Math.max(12, 1.5 * item.size)) {
        open.text += (gap > 0.2 * item.size ? " " : "") + item.str.trim();
        open.x1 = Math.max(open.x1, item.x + item.width);
        open.size = Math.max(open.size, item.size);
        open.at = Math.min(open.at, item.at);
      } else {
        open = { text: item.str.trim(), x0: item.x, x1: item.x + item.width, y: row.y, size: item.size, at: item.at, row: r };
        segments.push(open);
      }
    }
  });
  return segments.sort((a, b) => a.at - b.at);
}

// ---- real text ----------------------------------------------------------------------------------------------------------------------------------------

function textCheck(doc: PdfDoc): Check {
  // a page is a picture when it paints one and has next to no text, or draws shapes and has none (letters saved as outlines); an empty page is nothing
  const pictures = doc.pages.flatMap((p, i) => ((p.picture && inkOf(p) < 50) || (p.drawing && inkOf(p) === 0) ? [i + 1] : []));
  if (doc.pages.every((p) => inkOf(p) === 0)) return said("text", "problem", W.TEXT_NONE, W.TEXT_FIX);
  return pictures.length ? said("text", "problem", W.TEXT_SOME(pictures), W.TEXT_FIX) : said("text", "pass", W.TEXT_OK);
}

// ---- headings -----------------------------------------------------------------------------------------------------------------------------------------

const HEADINGS: { called: string; words: string[] }[] = [
  {
    called: "experience",
    words: ["experience", "work experience", "professional experience", "employment", "employment history", "work history", "career history", "berufserfahrung", "praxiserfahrung", "beruflicher werdegang", "werdegang"],
  },
  { called: "education", words: ["education", "academic background", "education and training", "ausbildung", "bildung", "bildungsweg", "studium", "akademischer werdegang"] },
  {
    called: "skills",
    words: ["skills", "technical skills", "key skills", "core skills", "skills and tools", "skills & tools", "tools", "tech stack", "competencies", "core competencies", "kenntnisse", "fähigkeiten", "it-kenntnisse", "edv-kenntnisse", "kompetenzen"],
  },
];
const bare = (line: string) => line.replace(/\s*:\s*$/, "").replace(/\s+/g, " ").trim();
const isHeading = (line: string) => HEADINGS.some((h) => h.words.includes(bare(line).toLowerCase()));

// a heading set in spaced capitals comes out as "S K I L L S"; the words of "W O R K  E X P E R I E N C E" run together, so the letters are read without their gaps
const apartOf = (line: string): string | null => {
  const tokens = bare(line).split(" ");
  return tokens.length >= 3 && tokens.every((t) => /^\p{L}$/u.test(t)) ? tokens.join("").toLowerCase() : null;
};
const squeezed = (words: string[]) => words.map((w) => w.replace(/\s+/g, ""));

function headingsCheck(lines: string[]): Check {
  const found = HEADINGS.map((h) => lines.map(bare).find((l) => h.words.includes(l.toLowerCase())));
  const missing = HEADINGS.filter((_, i) => found[i] === undefined);
  const have = found.filter((f): f is string => f !== undefined);
  if (missing.length === 0) return said("headings", "pass", W.HEADINGS_OK, null, have);
  const status = missing.length === HEADINGS.length ? "problem" : "look";
  const apart = lines.find((l) => {
    const letters = apartOf(l);
    return letters !== null && missing.some((h) => squeezed(h.words).includes(letters));
  });
  if (apart) return said("headings", status, W.HEADINGS_APART(bare(apart)), W.HEADINGS_FIX, have);
  return status === "problem" ? said("headings", "problem", W.HEADINGS_NONE, W.HEADINGS_FIX) : said("headings", "look", W.HEADINGS_SOME(missing.map((h) => h.called)), W.HEADINGS_FIX, have);
}

// ---- the name -----------------------------------------------------------------------------------------------------------------------------------------

const TITLES = /^(curriculum vitae|resume|résumé|cv|lebenslauf)$/i;
const notAName = (s: Segment) => TITLES.test(bare(s.text)) || isHeading(s.text) || /@|\d|www\.|https?:/i.test(s.text) || !/\p{L}/u.test(s.text);

// the size most letters of the page have
function usualSize(page: PdfPage): number {
  const items = page.items.filter((i) => i.str.trim() !== "").sort((a, b) => a.size - b.size);
  let half = items.reduce((n, i) => n + i.str.length, 0) / 2;
  for (const i of items) if ((half -= i.str.length) <= 0) return i.size;
  return 0;
}

// The name is taken to be the largest text of page 1 (a title such as "Curriculum Vitae" aside), or, when nothing is larger, the first line that can be one.
function nameCheck(page: PdfPage): Check {
  const segments = segmentsOf(page);
  const candidates = segments.filter((s) => !notAName(s));
  const largest = Math.max(0, ...candidates.map((s) => s.size));
  const big = candidates.filter((s) => s.size >= largest - 0.5).sort((a, b) => b.y - a.y);
  const first = largest >= 1.2 * usualSize(page) ? big[0] : candidates[0];
  if (!first) return said("name", "look", W.NAME_NOT_FOUND, W.NAME_FIX);

  // a first and a last name on two lines, both large
  const below = first === big[0] && !/\s/.test(first.text) ? big[1] : undefined;
  const text = below && first.y - below.y <= 1.8 * first.size ? `${first.text} ${below.text}` : first.text;
  const name = text.split(/\s*(?:[|,·•]|\s[-–—]\s)\s*/)[0].trim();
  const words = name.split(/\s+/);
  const singles = words.filter((w) => /^\p{L}$/u.test(w)).length;

  if (singles >= 3) return said("name", "problem", W.NAME_APART(name), W.NAME_FIX, [name]);
  if (words.length === 1 && /\p{Ll}\p{Lu}/u.test(name)) return said("name", "problem", W.NAME_JOINED(name), W.NAME_FIX, [name]);
  if (words.length > 6) return said("name", "look", W.NAME_NOT_FOUND, W.NAME_FIX);
  if (words.length === 1) return said("name", "look", W.NAME_ONE_WORD(name), W.NAME_FIX, [name]);
  const rowsBefore = new Set(segments.filter((s) => s.at < first.at).map((s) => s.row)).size;
  if (rowsBefore >= 5) return said("name", "look", W.NAME_LATE(name), W.NAME_FIX, [name]);
  return said("name", "pass", W.NAME_OK(name), null, [name]);
}

// what kind of address a link holds: "https", "mailto", "tel" ...
const kindOf = (url: string) => url.split(":")[0].toLowerCase();

// ---- contact details ----------------------------------------------------------------------------------------------------------------------------------

function contactCheck(doc: PdfDoc, text: string): Check {
  const { emails, phones, links } = findContactDetails(text);
  const found = [...new Set([...emails, ...phones, ...links])];
  if (emails.length === 0) {
    const behind = doc.pages.some((p) => p.links.some((l) => kindOf(l) === "mailto"));
    return said("contact", "problem", behind ? W.CONTACT_EMAIL_BEHIND_LINK : W.CONTACT_NO_EMAIL, W.CONTACT_FIX, found);
  }
  if (phones.length === 0) return said("contact", "look", W.CONTACT_NO_PHONE, W.CONTACT_FIX, found);
  return said("contact", "pass", W.CONTACT_OK, null, found);
}

// ---- reading order ------------------------------------------------------------------------------------------------------------------------------------

const MONTHS = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|mär|mai|okt|dez)[a-zä]*\.?|\b(present|today|heute|to|bis|since|seit)\b/gi;
// a date or a span of years: often set at the right or the left of a job's line, and not a column
const isDate = (s: Segment) => s.text.length <= 30 && /\b(19|20)\d{2}\b/.test(s.text) && !/\p{L}/u.test(s.text.replace(MONTHS, ""));
const meanLength = (segments: Segment[]) => segments.reduce((n, s) => n + s.text.length, 0) / segments.length;
// how many times one of these lines stands right under another: a column's lines follow each other, a city or a place at the right of each job line does not
const stacked = (segments: Segment[]) => [...segments].sort((a, b) => b.y - a.y).filter((s, i, all) => i > 0 && all[i - 1].y - s.y <= 3 * s.size).length;

// Two columns: a place across the page where at least four lines start, mostly one under another, with at least four lines wholly to its left beside them and nothing running over it.
function columnsOf(page: PdfPage, segments: Segment[]): { left: Segment[]; right: Segment[] } | null {
  const usable = segments.filter((s) => !isDate(s));
  let best: { left: Segment[]; right: Segment[] } | null = null;
  for (const { x0: x } of usable) {
    if (x < 0.25 * page.width || x > 0.8 * page.width) continue;
    const right = usable.filter((s) => s.x0 >= x - 3);
    if (right.length < 4 || (best && right.length <= best.right.length)) continue;
    const top = Math.max(...right.map((s) => s.y));
    const bottom = Math.min(...right.map((s) => s.y));
    const band = usable.filter((s) => s.y <= top + 2 && s.y >= bottom - 2 && s.x0 < x - 3);
    const left = band.filter((s) => s.x1 <= x - 8);
    if (left.length < 4 || left.length !== band.length) continue;
    const overlap = Math.min(top, Math.max(...left.map((s) => s.y))) - Math.max(bottom, Math.min(...left.map((s) => s.y)));
    if (overlap < 2.5 * right[0].size || meanLength(left) < 8 || meanLength(right) < 8 || stacked(right) < 3) continue;
    best = { left, right };
  }
  return best;
}

function orderOfPage(page: PdfPage): Check {
  const segments = segmentsOf(page);
  const columns = columnsOf(page, segments);
  if (columns) {
    const sides = segments.flatMap((s) => (columns.left.includes(s) ? ["l"] : columns.right.includes(s) ? ["r"] : []));
    const changes = sides.filter((side, i) => i > 0 && side !== sides[i - 1]).length;
    return changes >= 4 ? said("order", "problem", W.ORDER_COLUMNS_MIXED, W.ORDER_FIX) : said("order", "look", W.ORDER_COLUMNS_WHOLE, W.ORDER_FIX);
  }
  const jumps = segments.filter((s, i) => i > 0 && s.y > segments[i - 1].y + 3 * segments[i - 1].size).length;
  // the page's own top read last: after at least three lines, a line that stands above every line read before it, by more than three lines' height
  const restart = segments.some((s, i) => i >= 3 && s.y > Math.max(...segments.slice(0, i).map((e) => e.y)) + 3 * s.size);
  return jumps >= 2 || restart ? said("order", "look", W.ORDER_JUMPS, W.ORDER_FIX) : said("order", "pass", W.ORDER_OK);
}

const orderCheck = (doc: PdfDoc): Check => doc.pages.map(orderOfPage).reduce((worst, c) => (RANK[c.status] > RANK[worst.status] ? c : worst), said("order", "pass", W.ORDER_OK));

// ---- fonts --------------------------------------------------------------------------------------------------------------------------------------------

// signs that stand for no character a program knows: the private area, the "unknown" sign and stray control codes
const UNREADABLE = /[\u0001-\u0008\u000B\u000C\u000E-\u001F-�]/g;
// a list's own bullet sign at the start of a line is not a letter that was lost
const BULLET = /^\s*[-](\s|$)/;

function fontsCheck(doc: PdfDoc): Check {
  const unreadable = doc.pages.flatMap((p) => p.items).reduce((n, i) => n + (i.str.match(UNREADABLE)?.length ?? 0) - (BULLET.test(i.str) ? 1 : 0), 0);
  const type3 = [...new Set(doc.pages.flatMap((p) => p.fonts.filter((f) => f.type3).map((f) => f.name || "Type 3")))];
  if (unreadable >= 5) return said("fonts", "problem", W.FONTS_UNREADABLE(unreadable), W.FONTS_FIX, type3);
  if (type3.length) return said("fonts", "look", W.FONTS_TYPE3, W.FONTS_FIX, type3);
  if (unreadable > 0) return said("fonts", "look", W.FONTS_UNREADABLE(unreadable), W.FONTS_FIX);
  return said("fonts", "pass", W.FONTS_OK);
}

// ---- links --------------------------------------------------------------------------------------------------------------------------------------------

const sameAddress = (url: string) => url.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/+$/, "");

function linksCheck(doc: PdfDoc, text: string): Check {
  const written = [...new Set(findContactDetails(text).links)];
  const clickable = [...new Set(doc.pages.flatMap((p) => p.links))].filter((l) => !["mailto", "tel"].includes(kindOf(l)));
  if (written.length === 0 && clickable.length === 0) return said("links", "skipped", W.LINKS_NONE);
  const dead = written.filter((w) => !clickable.some((c) => sameAddress(c) === sameAddress(w)));
  if (dead.length) return said("links", "look", W.LINKS_NOT_CLICKABLE, W.LINKS_FIX, dead);
  const hidden = clickable.filter((c) => !text.toLowerCase().includes(sameAddress(c)));
  if (hidden.length) return said("links", "look", W.LINKS_BEHIND_WORDS, W.LINKS_FIX, hidden);
  return said("links", "pass", W.LINKS_OK, null, written);
}

// ---- all seven ----------------------------------------------------------------------------------------------------------------------------------------

export function checkPdf(doc: PdfDoc): AtsReport {
  const text = textOf(doc);
  const lines = text.split("\n").filter((l) => l.trim() !== "");
  const rest: CheckId[] = ["name", "headings", "contact", "order", "fonts", "links"];
  if (doc.pages.every((p) => inkOf(p) === 0)) return { text, checks: [textCheck(doc), ...rest.map((id) => said(id, "skipped", W.NOT_CHECKED))] };
  const first = doc.pages.find((p) => inkOf(p) > 0)!;
  return { text, checks: [textCheck(doc), nameCheck(first), headingsCheck(lines), contactCheck(doc, text), orderCheck(doc), fontsCheck(doc), linksCheck(doc, text)] };
}
