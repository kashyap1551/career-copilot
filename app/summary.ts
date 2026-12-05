// CR-31 A: what the short report shows of a fit report. The reports themselves (app/fitReport.ts, app/skillsOnly.ts) give one pick for each
// requirement as the page shows it (an ad sentence of several pieces is one), in the ad's order. Plain code chooses the top ones; no AI. Pure.

export type SummaryPick = {
  quote: string; // the ad's own words
  importance: "must" | "nice";
  state: "met" | "partly" | "missing" | "unjudged";
  lines: number[]; // the CV (or typed-list) lines that show it; empty for missing and unjudged
};

export const SUMMARY_TOP = 3;

// "Top": must-haves first, then the ad's order. Partly met counts as not met, as the counts do. What could not be judged is in neither list.
export function topPicks(picks: SummaryPick[]): { met: SummaryPick[]; missing: SummaryPick[] } {
  const ordered = [...picks.filter((p) => p.importance === "must"), ...picks.filter((p) => p.importance === "nice")];
  return {
    met: ordered.filter((p) => p.state === "met").slice(0, SUMMARY_TOP),
    missing: ordered.filter((p) => p.state === "missing" || p.state === "partly").slice(0, SUMMARY_TOP),
  };
}
