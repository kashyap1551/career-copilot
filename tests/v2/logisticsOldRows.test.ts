import { describe, expect, it } from "vitest";
import { decideLogistics, type AdLogistics, type AdPlace, type CvLogistics, type LogisticsStatus } from "@/lib/v2/logisticsRule";

// CR-52 part C: the logistics rule on the SHAPE of each of the 13 logistics rows of the Day 0C set (12 pairs; one ad is in two pairs), without any call. Rows are named by pair and requirement id only.
// No ad, key or CV text is copied or paraphrased in this file (CLAUDE.md rule 8): every place and number here is INVENTED and keeps only the relation the row has (same city, same country, another
// country, no country on the CV, silent CV). The real fixtures (the places as the ad keys state them, the CVs' places) are applied by the local script local-data/v2-review/logistics-old-rows.ts, which
// reads the git-ignored keys; its table by id is in docs/rounds/CR-52-report.md.
// The three CVs: the owner's is in a city of Germany (stand-in: Exampletown, DE); the analyst's has a place with no country (Exampleville); the developer's is in a city of Germany (stand-in: Sampleburg, DE).
// None of the three states availability or a permit.
//
// HAND-WORKED, from the reviewer's rule, one line for each row's relation:
//   P01 r9   places in one other country only                     -> missing
//   P02 r13  a place in another country                           -> missing
//   P03 r7   a place in the CV's country, another city            -> partly
//   P04 r1   start, duration, hours and a place in the CV's country; the CV silent on the first three -> partly (the place's status)
//   P05 r8   a place in the CV's country, another city            -> partly
//   P07 r6   a duration and three places (two abroad, one in the CV's country): the best place counts -> partly
//   P08 r8   "or nearby" around a city of the CV's country, CV elsewhere in it -> partly
//   P08 r9   a start month with no year and a least duration; the CV silent -> can't tell
//   P09 r6   a place abroad; the CV's place has no country         -> can't tell
//   P10 r7   a place in some country; the CV's place has no country -> can't tell
//   P11 r9   a place in the CV's country, another city            -> partly
//   P12 r3   hours and a duration; the CV silent                  -> can't tell
//   P12 r4   the same city as the CV                              -> met
// The old keys say missing for P09 r6, P10 r7 and P11 r9 (decided before this rule): the rule differs on those three, the other 10 agree. No old key is changed; the next set's keys follow the rule.

const none: AdLogistics = { kinds: [], mode: null, places: [], hoursMin: null, hoursMax: null, durationWeeks: null, start: null, contract: null, permitCountry: null, otherKind: null };
const at = (city: string, country: string, extra: Partial<AdPlace> = {}): AdPlace => ({ city, region: null, country, nearby: false, ...extra });
const onSite = (...places: AdPlace[]): AdLogistics => ({ ...none, kinds: ["place"], mode: "on_site", places });

const owner: CvLogistics = { place: { city: "Exampletown", region: null, country: "DE", lines: ["L1"] }, availability: [], permits: [] };
const analyst: CvLogistics = { place: { city: "Exampleville", region: null, country: null, lines: ["L1"] }, availability: [], permits: [] };
const dev: CvLogistics = { place: { city: "Sampleburg", region: null, country: "DE", lines: ["L3"] }, availability: [], permits: [] };

type Row = { id: string; ad: AdLogistics; cv: CvLogistics; rule: LogisticsStatus; oldKey: LogisticsStatus };
const ROWS: Row[] = [
  { id: "P01 r9", ad: onSite(at("Alphaville", "US"), at("Betaville", "US")), cv: owner, rule: "missing", oldKey: "missing" },
  { id: "P02 r13", ad: onSite(at("Gammapur", "IN")), cv: owner, rule: "missing", oldKey: "missing" },
  { id: "P03 r7", ad: onSite(at("Deltastadt", "DE")), cv: owner, rule: "partly", oldKey: "partly" },
  { id: "P04 r1", ad: { ...onSite(at("Epsilonburg", "DE")), kinds: ["start", "duration", "hours", "place"], start: "asap", durationWeeks: 40, hoursMin: 15, hoursMax: 15 }, cv: owner, rule: "partly", oldKey: "partly" },
  { id: "P05 r8", ad: onSite(at("Zetahafen", "DE")), cv: owner, rule: "partly", oldKey: "partly" },
  { id: "P07 r6", ad: { ...onSite(at("Etaville", "NL"), at("Thetastadt", "DE"), at("Iotagrad", "RS")), kinds: ["duration", "place"], durationWeeks: 10 }, cv: owner, rule: "partly", oldKey: "partly" },
  { id: "P08 r8", ad: { ...onSite(at("Kappastadt", "DE", { nearby: true })), mode: "hybrid" }, cv: owner, rule: "partly", oldKey: "partly" },
  { id: "P08 r9", ad: { ...none, kinds: ["start", "duration"], start: "09", durationWeeks: 14 }, cv: owner, rule: "cant_tell", oldKey: "cant_tell" },
  { id: "P09 r6", ad: onSite(at("Lambdaville", "ES")), cv: analyst, rule: "cant_tell", oldKey: "missing" },
  { id: "P10 r7", ad: onSite(at("Deltastadt", "DE")), cv: analyst, rule: "cant_tell", oldKey: "missing" },
  { id: "P11 r9", ad: onSite(at("Mustadt", "DE")), cv: dev, rule: "partly", oldKey: "missing" },
  { id: "P12 r3", ad: { ...none, kinds: ["hours", "duration"], hoursMin: 15, hoursMax: 15, durationWeeks: 40 }, cv: dev, rule: "cant_tell", oldKey: "cant_tell" },
  { id: "P12 r4", ad: onSite(at("Sampleburg", "DE")), cv: dev, rule: "met", oldKey: "met" },
];

describe("O1 the rule on the shape of the 13 logistics rows of the Day 0C set (invented stand-ins, no call)", () => {
  it("O1a there are 13 rows, none counted twice", () => {
    expect(ROWS).toHaveLength(13);
    expect(new Set(ROWS.map((r) => r.id)).size).toBe(13);
  });
  for (const row of ROWS) {
    it(`O1b ${row.id}: the rule gives ${row.rule}`, () => {
      expect(decideLogistics(row.ad, row.cv).status).toBe(row.rule);
    });
  }
  it("O1c 10 of the 13 agree with the old key; the 3 that differ are P09 r6, P10 r7 and P11 r9", () => {
    const got = ROWS.map((r) => ({ id: r.id, old: r.oldKey, rule: decideLogistics(r.ad, r.cv).status }));
    expect(got.filter((r) => r.old === r.rule)).toHaveLength(10);
    expect(got.filter((r) => r.old !== r.rule).map((r) => r.id)).toEqual(["P09 r6", "P10 r7", "P11 r9"]);
  });
  it("O1d the two rows with the analyst's place differ only because it has no country: with one, they would be decided (missing, as the old keys say)", () => {
    const withCountry: CvLogistics = { ...analyst, place: { ...analyst.place!, country: "GB" } };
    expect(decideLogistics(ROWS.find((r) => r.id === "P09 r6")!.ad, withCountry).status).toBe("missing");
    expect(decideLogistics(ROWS.find((r) => r.id === "P10 r7")!.ad, withCountry).status).toBe("missing");
  });
});
