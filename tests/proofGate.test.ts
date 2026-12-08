import { describe, expect, it } from "vitest";
import { jobs } from "@/fixtures/jobs";
import { profiles } from "@/fixtures/profiles";
import { match } from "@/lib/engine/match";
import { checkMatchWithRule, type RuledResult } from "@/lib/v2/cantTellRule";
import { CONTRACTS, LOGISTICS_KINDS, MODES, OTHER_KINDS, type AdLogistics, type CvLogistics, type LogisticsKind } from "@/lib/v2/logisticsRule";
import type { LogicalLine } from "@/lib/v2/logicalLines";
import { unprovenEngine, unprovenRuled } from "./setup/proofRules";

// CR-66 B3: the gate's own run. (tests/setup/proofGate.ts holds the same rules around the real functions for every other test.) A sweep of every logistics shape against CV facts with a real line, no line
// and a line the CV does not have; then every fixture profile against every fixture job. Zero results may claim "met" or "partly" and show nothing.

const LINES: LogicalLine[] = [{ id: "L1", text: "A made-up line", from: [1] }];
const NONE: AdLogistics = { kinds: [], mode: null, places: [], hoursMin: null, hoursMax: null, durationWeeks: null, start: null, contract: null, permitCountry: null, otherKind: null };
const PLACES: AdLogistics["places"][] = [[], [{ city: "Berlin", region: null, country: "DE", nearby: false }], [{ city: null, region: null, country: "DE", nearby: false }]];
const KINDS: LogisticsKind[][] = [...LOGISTICS_KINDS.map((k) => [k]), ...LOGISTICS_KINDS.filter((k) => k !== "place").map((k): LogisticsKind[] => ["place", k]), []];

const ads = KINDS.flatMap((kinds) =>
  [null, ...MODES].flatMap((mode) =>
    PLACES.map((places): AdLogistics => ({ ...NONE, kinds, mode, places, hoursMin: 20, hoursMax: 30, durationWeeks: 26, start: "2027-08", contract: CONTRACTS[0], permitCountry: "DE", otherKind: OTHER_KINDS[0] })),
  ),
);
const cvs = [["L1"], [], ["L9"]].flatMap((lines) =>
  [
    { city: "Berlin", hours: 20 },
    { city: "Worms", hours: 25 },
  ].map(({ city, hours }): CvLogistics => ({
    place: { city, region: null, country: "DE", lines },
    availability: [{ hoursMin: 10, hoursMax: hours, start: "asap", durationWeeks: 52, contract: CONTRACTS[0], otherKind: OTHER_KINDS[0], holds: true, lines }],
    permits: [{ country: "DE", holds: true, lines }],
  })),
);

describe("CR-66 B3: the gate", () => {
  it("PG1: the gate sees a planted claim with nothing to show (so it is not empty)", () => {
    const planted = { requirement: "R1", status: "met", lines: ["L9"] } as unknown as RuledResult;
    expect(unprovenRuled([planted, { ...planted, requirement: "R2", status: "partly", lines: [] }, { ...planted, requirement: "R3", status: "missing" }], LINES)).toEqual(["R1", "R2"]);
  });
  it("PG2: every logistics shape against every kind of CV fact: no claim without a CV line", () => {
    let claims = 0;
    const bad: string[] = [];
    for (const [a, logistics] of ads.entries()) {
      for (const [c, cv] of cvs.entries()) {
        const rows = checkMatchWithRule({ results: [] }, [{ id: "R1", type: "logistics", quote: "q", logistics }], LINES, { logistics: cv });
        claims += rows.filter((r) => r.status === "met" || r.status === "partly").length;
        if (unprovenRuled(rows, LINES).length > 0) bad.push(`ad ${a}, cv ${c}`);
      }
    }
    expect(bad).toEqual([]);
    expect(ads.length * cvs.length).toBe(14 * 4 * 3 * 6); // 7 single kinds, 6 pairs with the place, 1 empty; 4 modes; 3 lists of places; 6 CVs
    expect(claims).toBeGreaterThan(100); // the sweep does reach "met" and "partly"
  });
  it("PG3: every fixture profile against every fixture job (version 1)", () => {
    let met = 0;
    for (const profile of profiles) {
      for (const job of jobs) {
        const result = match(profile, job);
        const all = [...result.musts, ...result.nices];
        met += all.filter((r) => r.met).length;
        expect(unprovenEngine(all, profile), `${profile.id} ${job.id}`).toEqual([]);
      }
    }
    expect(met).toBeGreaterThan(0);
  });
});
