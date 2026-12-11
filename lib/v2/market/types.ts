// CR-87: what the market view keeps of one checked ad. It lives in the visitor's browser only (store.ts). Pure code.

import type { LiveLine, LiveReport } from "../live/pipeline";
import type { Group, ReqType, Status } from "../verdict";

export type MarketRow = {
  id: string;
  group: Group;
  type: ReqType;
  quote: string; // the ad's own words
  summary: string;
  status: Status; // decided by the check's code
  condition: boolean; // a job condition: never counted (CR-66)
  lines: LiveLine[]; // the CV lines that show it
  skill: string | null; // the standard skill name; null when it has none
};

export type MarketAd = { id: string; title: string | null; company: string | null; checkedAt: string; rows: MarketRow[] };

// A skill is something an ad asks for as a must-have or nice-to-have, and that is a tool, experience, education or a language. Tasks, qualities, places and hours, and conditions are not skills.
const SKILL_TYPES: readonly ReqType[] = ["tool", "experience", "education", "language"];
export const countsAsSkill = (r: MarketRow): boolean => (r.group === "must" || r.group === "nice") && SKILL_TYPES.includes(r.type) && !r.condition;

export const rowsOfReport = (report: LiveReport): MarketRow[] =>
  report.rows.map((r) => ({ id: r.id, group: r.group, type: r.type, quote: r.quote, summary: r.summary, status: r.status, condition: r.rule === "condition", lines: r.lines, skill: null }));
