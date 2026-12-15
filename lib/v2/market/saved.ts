// CR-87: what the market view keeps, in the visitor's own browser and nowhere else, and how it changes. Pure: it reads and writes nothing itself.

import { z } from "zod";
import type { InterviewResult } from "../interview/check";
import { REQ_TYPES } from "../schemas";
import { MARKET_MAX_ADS, MAX_REQUIREMENTS } from "./config";
import type { GapItem } from "./gapCheck";
import type { GroupAd } from "./group";
import { LINE_KINDS } from "./lineTypes";
import { skillKey } from "./skillMap";
import { applyTypeGroups, tidyName, type TypeProblems, type Typed } from "./typeGroup";
import { isAskable, type MarketAd } from "./types";

export type MarketPlan = { items: GapItem[]; rejected: number };
export type MarketNote = { about: string; text: string; at: string }; // a "this is wrong" note: about an ad's id, or an ad's id and a requirement's
export type MarketInterview = InterviewResult; // CR-90
// CR-100: the one grouping pass: when, which ads were in it, and what failed its checks. The field is there only once a pass was made, so what was saved before stays as it was.
export type MarketGrouping = { at: string; adIds: string[]; problems: Partial<TypeProblems> & { unknown: number; twice: number; left: number; unnamed: number } }; // CR-102: `stray` is there only for a pass of version 2
export type MarketData = { version: 1; cvKey: string; cvLines: string[]; ads: MarketAd[]; plans: Record<string, MarketPlan>; notes: MarketNote[]; interviews?: Record<string, MarketInterview>; grouping?: MarketGrouping };

const MAX_NOTE = 500;

// a short fingerprint of the CV's lines, to tell whether an ad was checked with the same CV. Not a secret and not security: the CV itself is saved beside it.
export function cvKeyOf(lines: string[]): string {
  let hash = 0x811c9dc5;
  for (const ch of lines.join("\n")) hash = Math.imul(hash ^ ch.codePointAt(0)!, 0x01000193) >>> 0;
  return `${lines.length}-${hash.toString(16)}`;
}

const sameAd = (a: MarketAd, b: MarketAd) => a.title === b.title && a.company === b.company && a.rows.map((r) => r.quote).join("\n") === b.rows.map((r) => r.quote).join("\n");

export function addAd(data: MarketData | null, cvLines: string[], ad: MarketAd): { ok: true; data: MarketData } | { ok: false; why: "otherCv" | "full" } {
  const cvKey = cvKeyOf(cvLines);
  const base: MarketData = data ?? { version: 1, cvKey, cvLines, ads: [], plans: {}, notes: [] };
  if (base.ads.length > 0 && base.cvKey !== cvKey) return { ok: false, why: "otherCv" };
  const replaced = base.ads.filter((a) => sameAd(a, ad)).map((a) => a.id);
  const kept = base.ads.filter((a) => !replaced.includes(a.id));
  if (kept.length >= MARKET_MAX_ADS) return { ok: false, why: "full" };
  return { ok: true, data: { ...base, cvKey, cvLines, ads: [...kept, ad], plans: without(base.plans, replaced), ...interviewsWithout(base, replaced) } };
}

const without = <T>(map: Record<string, T>, keys: string[]): Record<string, T> => Object.fromEntries(Object.entries(map).filter(([k]) => !keys.includes(k)));

// CR-90: the field is there only once questions were saved, so what was saved before stays as it was
const interviewsWithout = (data: MarketData, ids: string[]) => (data.interviews ? { interviews: without(data.interviews, ids) } : {});

export const removeAd = (data: MarketData, id: string): MarketData => ({ ...data, ads: data.ads.filter((a) => a.id !== id), plans: without(data.plans, [id]), ...interviewsWithout(data, [id]) });
export const setInterview = (data: MarketData, adId: string, prep: MarketInterview): MarketData => ({ ...data, interviews: { ...data.interviews, [adId]: prep } });
// the request of the grouping pass (CR-102): every saved ad that has a must-have or nice-to-have that is not a job condition, with those requirements and nothing else (never a CV line)
export const groupBody = (ads: MarketAd[]): { ads: GroupAd[] } => ({
  ads: ads
    .map((ad) => ({ id: ad.id, requirements: ad.rows.filter(isAskable).slice(0, MAX_REQUIREMENTS).map((r) => ({ id: r.id, type: r.type, quote: r.quote.slice(0, 1000), summary: r.summary.slice(0, 1000) })) }))
    .filter((ad) => ad.requirements.length > 0),
});
// the ads with a requirement that the last pass did not include (all of them before the first pass)
export const notGrouped = (data: MarketData): string[] => groupBody(data.ads).ads.map((a) => a.id).filter((id) => !data.grouping?.adIds.includes(id));
export const setGrouping = (data: MarketData, named: Typed[], problems: TypeProblems, at: string): MarketData => ({
  ...data,
  ads: applyTypeGroups(data.ads, named),
  grouping: { at, adIds: data.ads.map((a) => a.id).filter((id) => named.some((n) => n.ad === id)), problems },
});

// CR-102: the person puts one line in another group (a name), or in none ("not a skill": null). The line is theirs from then on: a later pass leaves it. False when the name cannot be shown as a skill name.
export function moveRow(data: MarketData, adId: string, rowId: string, skill: string | null): MarketData | null {
  const name = skill === null ? null : (tidyName(skill) ?? null);
  if (skill !== null && name === null) return null;
  return { ...data, ads: data.ads.map((ad) => (ad.id !== adId ? ad : { ...ad, rows: ad.rows.map((r) => (r.id !== rowId ? r : { ...r, kind: name === null ? ("other" as const) : ("skill" as const), skill: name, fixed: true })) })) };
}

// CR-102: the person gives a group another name. Every line of the group takes it and is theirs from then on. A name that is another group's merges the two. Null when the name cannot be shown.
export function renameGroup(data: MarketData, from: string, to: string): MarketData | null {
  const name = tidyName(to);
  if (name === undefined) return null;
  return { ...data, ads: data.ads.map((ad) => ({ ...ad, rows: ad.rows.map((r) => (r.skill !== null && r.kind === "skill" && skillKey(r.skill) === skillKey(from) ? { ...r, skill: name, fixed: true } : r)) })) };
}
export const setPlan = (data: MarketData, adId: string, plan: MarketPlan): MarketData => ({ ...data, plans: { ...data.plans, [adId]: plan } });
export function addNote(data: MarketData, about: string, text: string, at: string): MarketData {
  const tidy = text.trim().slice(0, MAX_NOTE);
  return tidy === "" ? data : { ...data, notes: [...data.notes, { about, text: tidy, at }] };
}

const line = z.object({ id: z.string(), text: z.string() });
const row = z.object({
  id: z.string(),
  group: z.enum(["must", "nice", "task"]),
  type: z.enum(REQ_TYPES),
  quote: z.string(),
  summary: z.string(),
  status: z.enum(["met", "partly", "missing", "cant_tell", "unconfirmed"]),
  condition: z.boolean(),
  lines: z.array(line),
  skill: z.string().nullable(),
  kind: z.enum(LINE_KINDS).optional(),
  fixed: z.boolean().optional(),
});
const gapItem = z.object({
  id: z.string(),
  status: z.enum(["missing", "partly"]),
  quote: z.string(),
  summary: z.string(),
  answered: z.boolean(),
  closest: line.nullable(),
  say: z.array(z.string()),
  project: z.object({ title: z.string(), steps: z.array(z.string()), weeks: z.enum(["1", "2"]) }).nullable(),
  leftOut: z.array(z.enum(["closest", "notYet", "plan", "project"])),
  years: z.enum(["only", "some"]).optional(),
});
const prepQuestion = z.object({
  id: z.string(),
  requirement: z.string(),
  kind: z.enum(["strength", "gap"]),
  status: z.enum(["met", "partly", "missing"]),
  quote: z.string(),
  summary: z.string(),
  question: z.string(),
  outline: z.array(z.object({ id: z.string(), text: z.string(), say: z.string().nullable() })),
});
const marketSchema = z.object({
  version: z.literal(1),
  cvKey: z.string(),
  cvLines: z.array(z.string()),
  ads: z.array(z.object({ id: z.string(), title: z.string().nullable(), company: z.string().nullable(), checkedAt: z.string(), rows: z.array(row) })),
  plans: z.record(z.string(), z.object({ items: z.array(gapItem), rejected: z.number() })),
  notes: z.array(z.object({ about: z.string(), text: z.string(), at: z.string() })),
  interviews: z.record(z.string(), z.object({ items: z.array(prepQuestion), asked: z.number(), dropped: z.number(), rejected: z.number() })).optional(),
  grouping: z.object({ at: z.string(), adIds: z.array(z.string()), problems: z.object({ unknown: z.number(), twice: z.number(), left: z.number(), unnamed: z.number(), stray: z.number().optional() }) }).optional(),
});

// what is in the browser, read. Something that is there but cannot be read is said to be so, never taken for nothing: the next save would write over it.
export function parseMarket(text: string | null): { data: MarketData | null; unreadable: boolean } {
  if (text === null) return { data: null, unreadable: false };
  try {
    const parsed = marketSchema.safeParse(JSON.parse(text));
    return parsed.success ? { data: parsed.data, unreadable: false } : { data: null, unreadable: true };
  } catch {
    return { data: null, unreadable: true };
  }
}
