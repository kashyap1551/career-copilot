// CR-87: every figure of the market view, counted by code from the saved checks (docs/market/CR-87-PLAN.md, "Words used by the counting"). No AI, no clock, no network; the same ads give the same
// figures in any order.

import { LEVELS, verdict, type Verdict } from "../verdict";
import { standardName } from "./mapping";
import { countsAsSkill, type MarketAd, type MarketRow } from "./types";

export type SkillRow = { skill: string; asked: number; asMust: number; asNice: number; met: number; partly: number; missing: number; cantTell: number };
export type RankedAd = { ad: MarketAd; verdict: Verdict };
export type Opener = { skill: string; adIds: string[] };

const keyOf = (skill: string) => skill.toLowerCase();
const byName = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

// how one ad's requirements of one skill stand: the must-haves speak for the skill, if there are any
function standing(rows: MarketRow[]): "met" | "partly" | "missing" | "cantTell" {
  if (rows.every((r) => r.status === "met")) return "met";
  if (rows.some((r) => r.status === "met" || r.status === "partly")) return "partly";
  return rows.every((r) => r.status === "missing") ? "missing" : "cantTell";
}

export function skillTable(ads: MarketAd[]): SkillRow[] {
  const table = new Map<string, SkillRow & { spellings: string[] }>();
  for (const ad of ads) {
    const here = new Map<string, MarketRow[]>();
    for (const r of ad.rows) {
      if (!countsAsSkill(r) || r.skill === null) continue;
      here.set(keyOf(r.skill), [...(here.get(keyOf(r.skill)) ?? []), r]);
    }
    for (const [key, rows] of here) {
      const line = table.get(key) ?? { skill: "", spellings: [], asked: 0, asMust: 0, asNice: 0, met: 0, partly: 0, missing: 0, cantTell: 0 };
      const musts = rows.filter((r) => r.group === "must");
      line.asked += 1;
      if (musts.length > 0) line.asMust += 1;
      else line.asNice += 1;
      line[standing(musts.length > 0 ? musts : rows)] += 1;
      line.spellings.push(...rows.map((r) => r.skill!));
      table.set(key, line);
    }
  }
  return [...table.values()]
    .map(({ spellings, ...line }) => ({ ...line, skill: standardName([...spellings].sort(byName)[0])! }))
    .sort((a, b) => b.asked - a.asked || b.asMust - a.asMust || byName(a.skill, b.skill));
}

// the check's own verdict of an ad; with `assumeMet`, as if every requirement of that skill were met
export function adVerdict(ad: MarketAd, assumeMet?: string): Verdict {
  return verdict(
    ad.rows
      .filter((r) => !r.condition)
      .map((r) => ({ group: r.group, type: r.type, status: assumeMet !== undefined && countsAsSkill(r) && r.skill !== null && keyOf(r.skill) === keyOf(assumeMet) ? ("met" as const) : r.status })),
  );
}

export const isOpen = (v: Verdict): boolean => v.level === "Good" || v.level === "Strong";

export function bestRoles(ads: MarketAd[]): RankedAd[] {
  const judged = (v: Verdict) => Math.max(v.mustJudged, 1); // with none judged the points are 0, so the share is 0
  return ads
    .map((ad) => ({ ad, verdict: adVerdict(ad) }))
    .sort(
      (a, b) =>
        LEVELS.indexOf(b.verdict.level) - LEVELS.indexOf(a.verdict.level) ||
        b.verdict.points * judged(a.verdict) - a.verdict.points * judged(b.verdict) || // the shares compared without a division
        b.verdict.mustMet - a.verdict.mustMet ||
        byName(a.ad.title ?? "", b.ad.title ?? "") ||
        byName(a.ad.id, b.ad.id),
    );
}

export function opensMost(ads: MarketAd[], most = 3): Opener[] {
  const closed = ads.filter((ad) => !isOpen(adVerdict(ad)));
  return skillTable(ads)
    .map((line) => ({ line, adIds: closed.filter((ad) => isOpen(adVerdict(ad, line.skill))).map((ad) => ad.id).sort(byName) }))
    .filter((o) => o.adIds.length > 0)
    .sort((a, b) => b.adIds.length - a.adIds.length || b.line.asMust - a.line.asMust || byName(a.line.skill, b.line.skill))
    .slice(0, most)
    .map((o) => ({ skill: o.line.skill, adIds: o.adIds }));
}
