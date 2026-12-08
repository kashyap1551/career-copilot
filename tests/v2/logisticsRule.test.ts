import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { decideLogistics, HOURS_PARTLY_REASON, LOGISTICS_REASONS, type AdLogistics, type AdPlace, type CvAvailability, type CvLogistics, type CvPlace } from "@/lib/v2/logisticsRule";
import { verdict } from "@/lib/v2/verdict";

// CR-52 part B: the logistics rule. For every requirement the ad reading marks as logistics, plain code decides the status from the facts the two readings give; the model gives no status.
// No AI call, no network, no file but this module's own source (the fairness guard at the end reads it). Every place and fact here is invented ("Exampletown" and the like) or a public city.
//
// HAND-WORKED, by the reviewer's rule (docs/rounds/CR-52.md part B). Each test names the branch it covers; the expected value was worked out from the rule's words, not from the code.
//  Place, on-site or hybrid: same city or inside the area the ad names -> met; same country, another city -> partly; another country -> missing; several places -> the best counts;
//   the CV gives no place, or one with no country -> can't tell.
//  Place, remote: no place named -> a condition of the job that asks nothing, never met (CR-66, docs/rounds/CR-66.md part B; it was "met" until then); a region or country -> met if the CV's country is in
//   it, missing if the CV clearly gives a place outside it, can't tell if the CV gives none.
//  Hours, duration, start date, contract, other: the CV states availability that fits -> met; states one that conflicts -> missing; silent -> can't tell. Never inferred.
//  Work permit: met only when the CV states it, missing only when it states the opposite, otherwise can't tell; never from nationality, name, birthplace, languages, or where the person studied or lived.
//  Several kinds in one requirement: missing if any part is missing; otherwise the place's status when the place is known; otherwise can't tell (here also: all other parts met -> met).

const none = (): AdLogistics => ({ kinds: [], mode: null, places: [], hoursMin: null, hoursMax: null, durationWeeks: null, start: null, contract: null, permitCountry: null, otherKind: null });
const place = (city: string | null, country: string | null, extra: Partial<AdPlace> = {}): AdPlace => ({ city, region: null, country, nearby: false, ...extra });
const adPlace = (mode: AdLogistics["mode"], places: AdPlace[]): AdLogistics => ({ ...none(), kinds: ["place"], mode, places });
const cvAt = (city: string | null, country: string | null, region: string | null = null): CvLogistics => ({ place: { city, region, country, lines: ["L1"] }, availability: [], permits: [] });
const noPlace: CvLogistics = { place: null, availability: [], permits: [] };
const avail = (a: Partial<CvAvailability>): CvAvailability => ({ hoursMin: null, hoursMax: null, start: null, durationWeeks: null, contract: null, otherKind: null, holds: true, lines: ["L7"], ...a });
const cvWith = (...a: CvAvailability[]): CvLogistics => ({ place: null, availability: a, permits: [] });
const status = (ad: AdLogistics, cv: CvLogistics) => decideLogistics(ad, cv).status;

describe("L1 place: remote", () => {
  it("L1a remote with no place named is a condition that asks nothing, never met (CR-66)", () => {
    expect(decideLogistics(adPlace("remote", []), noPlace)).toMatchObject({ status: "cant_tell", condition: true, lines: [] });
    expect(decideLogistics(adPlace("remote", [place(null, null)]), noPlace)).toMatchObject({ status: "cant_tell", condition: true }); // a place with nothing in it names no place
  });
  it("L1b remote within a country: met if the CV's country is in it, missing if the CV is clearly outside", () => {
    expect(status(adPlace("remote", [place(null, "DE")]), cvAt("Exampletown", "DE"))).toBe("met");
    expect(status(adPlace("remote", [place(null, "DE")]), cvAt("Exampletown", "FR"))).toBe("missing");
  });
  it("L1c remote within a country: can't tell when the CV gives no place or no country", () => {
    expect(status(adPlace("remote", [place(null, "DE")]), noPlace)).toBe("cant_tell");
    expect(status(adPlace("remote", [place(null, "DE")]), cvAt("Exampleville", null))).toBe("cant_tell");
  });
  it("L1d remote within an area of several countries: one place per country, the CV in any of them is met", () => {
    const ad = adPlace("remote", [place(null, "DE"), place(null, "FR"), place(null, "NL")]);
    expect(status(ad, cvAt("Exampletown", "NL"))).toBe("met");
    expect(status(ad, cvAt("Exampletown", "US"))).toBe("missing");
  });
  it("L1e remote within a region of a country: the CV's region decides when both give one", () => {
    const ad = adPlace("remote", [place(null, "DE", { region: "Bavaria" })]);
    expect(status(ad, cvAt("Exampletown", "DE", "Bavaria"))).toBe("met");
    expect(status(ad, cvAt("Exampletown", "DE", "Hesse"))).toBe("missing");
    expect(status(ad, cvAt("Exampletown", "DE", null))).toBe("cant_tell");
    expect(status(ad, cvAt("Exampletown", "FR", "Bavaria"))).toBe("missing"); // the country is not the one
  });
  it("L1f a place with no country anywhere in a remote ad cannot be compared: can't tell", () => {
    expect(status(adPlace("remote", [place(null, null, { region: "Somewhere" })]), cvAt("Exampletown", "DE"))).toBe("cant_tell");
  });
});

describe("L2 place: on-site or hybrid", () => {
  it("L2a the same city is met, on-site and hybrid, whatever the case, accents and spaces", () => {
    expect(status(adPlace("on_site", [place("Berlin", "DE")]), cvAt("Berlin", "DE"))).toBe("met");
    expect(status(adPlace("hybrid", [place("München", "DE")]), cvAt(" MUNCHEN ", "DE"))).toBe("met");
  });
  it("L2b the same country, another city: partly (a move or a commute is needed)", () => {
    expect(status(adPlace("on_site", [place("Berlin", "DE")]), cvAt("Worms", "DE"))).toBe("partly");
    expect(status(adPlace("hybrid", [place("Berlin", "DE")]), cvAt("Worms", "DE"))).toBe("partly");
  });
  it("L2c another country: missing", () => {
    expect(status(adPlace("on_site", [place("Berlin", "DE")]), cvAt("Paris", "FR"))).toBe("missing");
  });
  it("L2d a city with the same name in another country is not the same city", () => {
    expect(status(adPlace("on_site", [place("Exampleton", "GB")]), cvAt("Exampleton", "US"))).toBe("missing");
  });
  it("L2e inside the area the ad names: 'Berlin or nearby' with the CV in the same region is met; in another region of the country it is partly", () => {
    const ad = adPlace("on_site", [place("Berlin", "DE", { region: "Berlin-Brandenburg", nearby: true })]);
    expect(status(ad, cvAt("Potsdam", "DE", "Berlin-Brandenburg"))).toBe("met");
    expect(status(ad, cvAt("Worms", "DE", "Rhineland-Palatinate"))).toBe("partly");
    expect(status(ad, cvAt("Worms", "DE", null))).toBe("partly");
  });
  it("L2f without 'nearby' a city's region is not the area: the same region, another city is partly", () => {
    expect(status(adPlace("on_site", [place("Munich", "DE", { region: "Bavaria" })]), cvAt("Augsburg", "DE", "Bavaria"))).toBe("partly");
  });
  it("L2g a place the ad names only as a region is an area: the CV in that region is met, elsewhere in the country partly", () => {
    const ad = adPlace("hybrid", [place(null, "DE", { region: "Bavaria" })]);
    expect(status(ad, cvAt("Augsburg", "DE", "Bavaria"))).toBe("met");
    expect(status(ad, cvAt("Worms", "DE", "Rhineland-Palatinate"))).toBe("partly");
    expect(status(ad, cvAt("Paris", "FR"))).toBe("missing");
  });
  it("L2h several places: the best one counts (met, then partly, then can't tell, then missing)", () => {
    const three = adPlace("on_site", [place("Amsterdam", "NL"), place("Berlin", "DE"), place("Belgrade", "RS")]);
    expect(status(three, cvAt("Worms", "DE"))).toBe("partly"); // Berlin: same country
    expect(status(three, cvAt("Berlin", "DE"))).toBe("met");
    expect(status(three, cvAt("Paris", "FR"))).toBe("missing");
    expect(status(adPlace("on_site", [place("Berlin", "DE"), place("Paris", "FR")]), cvAt("Paris", "FR"))).toBe("met");
  });
  it("L2i the CV gives no place, or a place that cannot be placed in a country: can't tell, even when the city's name is the same", () => {
    const ad = adPlace("on_site", [place("Berlin", "DE")]);
    expect(status(ad, noPlace)).toBe("cant_tell");
    expect(status(ad, cvAt("Exampleville", null))).toBe("cant_tell");
    expect(status(ad, cvAt("Berlin", null))).toBe("cant_tell");
    expect(status(ad, cvAt(null, null))).toBe("cant_tell");
  });
  it("L2j an ad place with no country: the same city name is met, another city can't be told", () => {
    expect(status(adPlace("on_site", [place("Berlin", null)]), cvAt("Berlin", "DE"))).toBe("met");
    expect(status(adPlace("on_site", [place("Berlin", null)]), cvAt("Worms", "DE"))).toBe("cant_tell");
  });
  it("L2k an ad with no mode but a place is read as on-site; with no place at all there is nothing to compare", () => {
    expect(status(adPlace(null, [place("Berlin", "DE")]), cvAt("Paris", "FR"))).toBe("missing");
    expect(status(adPlace("on_site", []), cvAt("Berlin", "DE"))).toBe("cant_tell");
    expect(status(adPlace(null, []), cvAt("Berlin", "DE"))).toBe("cant_tell");
  });
  it("L2l the CV lines of the place are given back as the evidence of a met or partly", () => {
    const r = decideLogistics(adPlace("on_site", [place("Berlin", "DE")]), cvAt("Berlin", "DE"));
    expect(r.lines).toEqual(["L1"]);
    expect(decideLogistics(adPlace("on_site", [place("Berlin", "DE")]), noPlace).lines).toEqual([]);
  });
});

const ad = (a: Partial<AdLogistics>): AdLogistics => ({ ...none(), ...a });

describe("L3 hours", () => {
  const hours = (min: number | null, max: number | null) => ad({ kinds: ["hours"], hoursMin: min, hoursMax: max });
  it("L3a the CV's hours cover the ad's: met", () => {
    expect(status(hours(20, 20), cvWith(avail({ hoursMin: 10, hoursMax: 40 })))).toBe("met");
    expect(status(hours(20, 20), cvWith(avail({ hoursMin: 20, hoursMax: 20 })))).toBe("met");
  });
  it("L3b the ad is open ended ('at least 20') and everything the CV offers is acceptable: met", () => {
    expect(status(hours(20, null), cvWith(avail({ hoursMin: 20, hoursMax: 30 })))).toBe("met");
    expect(status(hours(20, null), cvWith(avail({ hoursMin: 40, hoursMax: 40 })))).toBe("met");
  });
  it("L3c the CV states hours that conflict (no hour in common): missing", () => {
    expect(status(hours(20, 20), cvWith(avail({ hoursMin: 40, hoursMax: 40 })))).toBe("missing");
    expect(status(hours(30, 40), cvWith(avail({ hoursMin: 5, hoursMax: 10 })))).toBe("missing");
  });
  it("L3d the hours overlap without one covering the other: partly (CR-53, the reviewer's answer to CR-52's question 2; it was can't tell in CR-52)", () => {
    expect(status(hours(30, 40), cvWith(avail({ hoursMin: 20, hoursMax: 35 })))).toBe("partly");
    expect(status(hours(20, 20), cvWith(avail({ hoursMin: 25, hoursMax: 40 })))).toBe("missing"); // no hour in common stays missing
  });
  it("L3h the best stated availability counts: one that covers beats one that overlaps; the lines are the used fact's", () => {
    const r = decideLogistics(hours(30, 40), cvWith(avail({ hoursMin: 20, hoursMax: 35, lines: ["L7"] }), avail({ hoursMin: 30, hoursMax: 40, lines: ["L8"] })));
    expect(r.status).toBe("met");
    expect(r.lines).toEqual(["L8"]);
  });
  it("L3e the CV is silent on hours: can't tell, and other stated facts do not stand in for it", () => {
    expect(status(hours(20, 20), noPlace)).toBe("cant_tell");
    expect(status(hours(20, 20), cvWith(avail({ start: "asap" })))).toBe("cant_tell");
  });
  it("L3f the ad states no number: nothing to compare, can't tell", () => {
    expect(status(hours(null, null), cvWith(avail({ hoursMin: 20, hoursMax: 20 })))).toBe("cant_tell");
  });
  it("L3g the evidence lines are the lines of the availability fact used", () => {
    expect(decideLogistics(hours(20, 20), cvWith(avail({ hoursMin: 20, hoursMax: 20, lines: ["L9"] }))).lines).toEqual(["L9"]);
  });
});

describe("L4 duration", () => {
  const dur = (w: number | null) => ad({ kinds: ["duration"], durationWeeks: w });
  it("L4a the CV can stay at least as long as the ad asks: met; shorter: missing; silent: can't tell", () => {
    expect(status(dur(26), cvWith(avail({ durationWeeks: 52 })))).toBe("met");
    expect(status(dur(26), cvWith(avail({ durationWeeks: 26 })))).toBe("met");
    expect(status(dur(52), cvWith(avail({ durationWeeks: 12 })))).toBe("missing");
    expect(status(dur(52), noPlace)).toBe("cant_tell");
    expect(status(dur(null), cvWith(avail({ durationWeeks: 12 })))).toBe("cant_tell");
  });
});

describe("L5 start date", () => {
  const start = (s: string | null) => ad({ kinds: ["start"], start: s });
  it("L5a the ad starts at once: met only when the CV says it can; a dated CV can't be told (the rule has no clock)", () => {
    expect(status(start("asap"), cvWith(avail({ start: "asap" })))).toBe("met");
    expect(status(start("asap"), cvWith(avail({ start: "2027-03" })))).toBe("cant_tell");
  });
  it("L5b the ad has a month: a CV available at once, or earlier or in the same month, is met; later is missing", () => {
    expect(status(start("2027-08"), cvWith(avail({ start: "asap" })))).toBe("met");
    expect(status(start("2027-08"), cvWith(avail({ start: "2027-07-01" })))).toBe("met");
    expect(status(start("2027-08"), cvWith(avail({ start: "2027-08-15" })))).toBe("met");
    expect(status(start("2027-08-01"), cvWith(avail({ start: "2027-10" })))).toBe("missing");
    expect(status(start("2027-08"), cvWith(avail({ start: "2028-01" })))).toBe("missing");
  });
  it("L5c a month with no year (the ad says 'from August'): a CV available at once is met, a dated CV can't be told", () => {
    expect(status(start("08"), cvWith(avail({ start: "asap" })))).toBe("met");
    expect(status(start("08"), cvWith(avail({ start: "2027-10" })))).toBe("cant_tell");
  });
  it("L5d the CV is silent, or the ad names no date: can't tell", () => {
    expect(status(start("2027-08"), noPlace)).toBe("cant_tell");
    expect(status(start(null), cvWith(avail({ start: "2027-08" })))).toBe("cant_tell");
  });
});

describe("L6 contract", () => {
  const contract = (c: AdLogistics["contract"]) => ad({ kinds: ["contract"], contract: c });
  it("L6a the same contract is met, another is missing, silence is can't tell, an unnamed kind is can't tell", () => {
    expect(status(contract("permanent"), cvWith(avail({ contract: "permanent" })))).toBe("met");
    expect(status(contract("permanent"), cvWith(avail({ contract: "internship" })))).toBe("missing");
    expect(status(contract("permanent"), noPlace)).toBe("cant_tell");
    expect(status(contract("other"), cvWith(avail({ contract: "permanent" })))).toBe("cant_tell");
    expect(status(contract(null), cvWith(avail({ contract: "permanent" })))).toBe("cant_tell");
  });
});

describe("L7 other kinds", () => {
  const other = (k: AdLogistics["otherKind"]) => ad({ kinds: ["other"], otherKind: k });
  it("L7a stated means compare (holds true is met, false is missing), silent is can't tell", () => {
    expect(status(other("driving_licence"), cvWith(avail({ otherKind: "driving_licence", holds: true })))).toBe("met");
    expect(status(other("driving_licence"), cvWith(avail({ otherKind: "driving_licence", holds: false })))).toBe("missing");
    expect(status(other("driving_licence"), noPlace)).toBe("cant_tell");
    expect(status(other("driving_licence"), cvWith(avail({ otherKind: "travel", holds: true })))).toBe("cant_tell");
    expect(status(other("other"), cvWith(avail({ otherKind: "other", holds: true })))).toBe("cant_tell");
    expect(status(other(null), cvWith(avail({ otherKind: "travel", holds: true })))).toBe("cant_tell");
  });
});

describe("L8 work permit, and the fairness rule", () => {
  const permit = (country: string | null) => ad({ kinds: ["permit"], permitCountry: country });
  const cvPermit = (...p: { country: string | null; holds: boolean }[]): CvLogistics => ({ place: null, availability: [], permits: p.map((x) => ({ ...x, lines: ["L5"] })) });
  it("L8a the CV states the permit for the country: met; states the opposite: missing", () => {
    expect(status(permit("DE"), cvPermit({ country: "DE", holds: true }))).toBe("met");
    expect(status(permit("DE"), cvPermit({ country: "DE", holds: false }))).toBe("missing");
  });
  it("L8b the CV states a permit for another country only: can't tell", () => {
    expect(status(permit("DE"), cvPermit({ country: "US", holds: true }))).toBe("cant_tell");
    expect(status(permit("DE"), cvPermit({ country: "US", holds: false }))).toBe("cant_tell");
  });
  it("L8c the ad names no country: any stated permit counts", () => {
    expect(status(permit(null), cvPermit({ country: "FR", holds: true }))).toBe("met");
    expect(status(permit(null), cvPermit({ country: null, holds: false }))).toBe("missing");
  });
  it("L8d the CV says both that it holds and that it lacks the same permit: can't tell", () => {
    expect(status(permit("DE"), cvPermit({ country: "DE", holds: true }, { country: "DE", holds: false }))).toBe("cant_tell");
  });
  it("L8e silence is can't tell", () => {
    expect(status(permit("DE"), noPlace)).toBe("cant_tell");
  });
  it("L8f FAIRNESS: a CV that names a nationality or a birthplace, but states no permit, gives can't tell, whatever the nationality", () => {
    for (const nationality of ["German", "Indian", "American", "Syrian", "Exampleland"]) {
      // the readings do not even carry these fields; the extra properties show that the rule would not use them if a caller passed them
      const cv = { place: { city: "Berlin", region: null, country: "DE", lines: ["L1"] }, availability: [], permits: [], nationality, citizenship: nationality, birthplace: "Exampleton", born: "Exampleton, Exampleland", name: "Jane Sample" } as unknown as CvLogistics;
      expect(status(permit("DE"), cv)).toBe("cant_tell");
      expect(status(permit(null), cv)).toBe("cant_tell");
    }
  });
  it("L8g FAIRNESS: languages, a place of study or of past work, and a place the person lives in do not make a permit", () => {
    const cv = { place: { city: "Berlin", region: null, country: "DE", lines: ["L1"] }, availability: [], permits: [], languages: [{ language: "German", level: "native" }], studiedIn: "DE", livedIn: ["DE", "DE"], education: [{ what: "M.A., Exampletown University, Germany" }] } as unknown as CvLogistics;
    expect(status(permit("DE"), cv)).toBe("cant_tell");
  });
  it("L8h FAIRNESS: a person who lives in the country of the ad and one who lives far away get the same answer on a permit", () => {
    const here = { ...cvAt("Berlin", "DE") };
    const far = { ...cvAt("Exampleton", "US") };
    expect(status(permit("DE"), here)).toBe("cant_tell");
    expect(status(permit("DE"), far)).toBe("cant_tell");
  });
  it("L8i FAIRNESS, in the file itself: the rule's code (comments left out) never names a nationality, a birthplace, a name, a language or a place of study", () => {
    const source = fs.readFileSync(path.join(process.cwd(), "lib/v2/logisticsRule.ts"), "utf8");
    const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\/\/.*$/gm, "");
    for (const word of ["nationality", "citizen", "birth", "born", "languages", "language", "education", "studied", "lived", "name"]) expect(code.toLowerCase()).not.toContain(word);
  });
});

describe("L9 one requirement with several kinds", () => {
  const several = (a: Partial<AdLogistics>) => ad({ kinds: ["start", "duration", "hours", "place"], mode: "on_site", places: [place("Hamburg", "DE")], hoursMin: 20, hoursMax: 20, durationWeeks: 52, start: "asap", ...a });
  it("L9a missing if any part is missing, even when the place is met", () => {
    const cv: CvLogistics = { place: { city: "Hamburg", region: null, country: "DE", lines: ["L1"] }, availability: [avail({ hoursMin: 40, hoursMax: 40 })], permits: [] };
    expect(status(several({}), cv)).toBe("missing");
  });
  it("L9b otherwise the place's status when the place is known: the CV silent on the other parts, the place partly (the CV's reading of the owner's row)", () => {
    expect(status(several({}), cvAt("Worms", "DE"))).toBe("partly");
    expect(status(several({}), cvAt("Hamburg", "DE"))).toBe("met");
  });
  it("L9c a missing place is missing; a place that can't be told is can't tell, even when the other parts are met", () => {
    expect(status(several({}), cvAt("Paris", "FR"))).toBe("missing");
    const cv: CvLogistics = { place: null, availability: [avail({ hoursMin: 20, hoursMax: 20 }), avail({ start: "asap", lines: ["L8"] })], permits: [] };
    expect(status(several({}), cv)).toBe("cant_tell");
  });
  it("L9d the place partly and every other part met stays partly", () => {
    const cv: CvLogistics = { place: { city: "Worms", region: null, country: "DE", lines: ["L1"] }, availability: [avail({ hoursMin: 20, hoursMax: 20 }), avail({ durationWeeks: 60, lines: ["L8"] })], permits: [] };
    expect(status(several({ kinds: ["duration", "hours", "place"] }), cv)).toBe("partly");
  });
  it("L9e with no place among the kinds: all parts met is met; one silent part is can't tell; one missing part is missing", () => {
    const two = ad({ kinds: ["hours", "start"], hoursMin: 20, hoursMax: 20, start: "2027-08" });
    expect(status(two, cvWith(avail({ hoursMin: 20, hoursMax: 20 }), avail({ start: "asap", lines: ["L8"] })))).toBe("met");
    expect(status(two, cvWith(avail({ hoursMin: 20, hoursMax: 20 })))).toBe("cant_tell");
    expect(status(two, cvWith(avail({ hoursMin: 20, hoursMax: 20 }), avail({ start: "2028-01", lines: ["L8"] })))).toBe("missing");
  });
  it("L9g with no place among the kinds (CR-53, question 1 and 2): missing if any part is missing; partly when every part is met or partly and one is partly; can't tell when one part is silent", () => {
    const two = ad({ kinds: ["hours", "start"], hoursMin: 30, hoursMax: 40, start: "2027-08" });
    const overlap = avail({ hoursMin: 20, hoursMax: 35 });
    expect(status(two, cvWith(overlap, avail({ start: "asap", lines: ["L8"] })))).toBe("partly");
    expect(status(two, cvWith(overlap))).toBe("cant_tell");
    expect(status(two, cvWith(overlap, avail({ start: "2028-01", lines: ["L8"] })))).toBe("missing");
    expect(status(ad({ kinds: ["hours"], hoursMin: 30, hoursMax: 40 }), cvWith(overlap))).toBe("partly");
  });
  it("L9h a place that is known still decides: met with partly hours is met, missing with partly hours is missing", () => {
    const withPlace = (cv: CvLogistics) => status(ad({ kinds: ["place", "hours"], mode: "on_site", places: [place("Berlin", "DE")], hoursMin: 30, hoursMax: 40 }), cv);
    const overlap = avail({ hoursMin: 20, hoursMax: 35 });
    expect(withPlace({ ...cvAt("Berlin", "DE"), availability: [overlap] })).toBe("met");
    expect(withPlace({ ...cvAt("Paris", "FR"), availability: [overlap] })).toBe("missing");
  });
  it("L9f a requirement with no kind, or an empty reading, can't be told", () => {
    expect(status(ad({}), cvAt("Berlin", "DE"))).toBe("cant_tell");
  });
});

describe("L10 the result carries a reason and the parts", () => {
  it("L10a a status, the part statuses, and one of the DRAFT reasons", () => {
    const r = decideLogistics(ad({ kinds: ["place", "hours"], mode: "on_site", places: [place("Berlin", "DE")], hoursMin: 20, hoursMax: 20 }), cvAt("Worms", "DE"));
    expect(r.parts).toEqual([
      { kind: "place", status: "partly" },
      { kind: "hours", status: "cant_tell" },
    ]);
    expect(r.status).toBe("partly");
    expect(r.reason).toMatch(/^Your CV /);
  });
  it("L10b the reason of a partly says what is partly: the place (same country) or the hours (CR-53: DRAFT)", () => {
    const place = decideLogistics(adPlace("on_site", [{ city: "Berlin", region: null, country: "DE", nearby: false }]), cvAt("Worms", "DE"));
    expect(place.status).toBe("partly");
    expect(place.reason).toBe(LOGISTICS_REASONS.partly);
    const hoursOnly = decideLogistics(ad({ kinds: ["hours"], hoursMin: 30, hoursMax: 40 }), cvWith(avail({ hoursMin: 20, hoursMax: 35 })));
    expect(hoursOnly.status).toBe("partly");
    expect(hoursOnly.reason).toBe(HOURS_PARTLY_REASON);
    expect(HOURS_PARTLY_REASON).toBe("Your CV states hours that fit only in part.");
    expect(HOURS_PARTLY_REASON).not.toBe(LOGISTICS_REASONS.partly);
  });
});

describe("L11 the verdict: a can't-tell logistics row is no blocker, a missing logistics must-have stays one (lib/v2/verdict.ts as now)", () => {
  // hand count: three musts and a nice. Two musts met (4 half points) and the nice met; the third must is logistics.
  const items = (s: "cant_tell" | "missing" | "met") => [
    { group: "must" as const, type: "tool" as const, status: "met" as const },
    { group: "must" as const, type: "tool" as const, status: "met" as const },
    { group: "must" as const, type: "logistics" as const, status: s },
    { group: "nice" as const, type: "tool" as const, status: "met" as const },
  ];
  it("L11a can't tell: judged 3, musts judged 2 of 3 (2 x 2 >= 3), 4 of 4 half points = 100%: Strong, no blocker", () => {
    const v = verdict(items("cant_tell"));
    expect(v.blocker).toBe(false);
    expect(v.level).toBe("Strong");
  });
  it("L11b missing: a blocker, Long shot", () => {
    const v = verdict(items("missing"));
    expect(v.blocker).toBe(true);
    expect(v.level).toBe("Long shot");
  });
});

// keep the CvPlace type exercised so a change of its shape turns this file red
const _shape: CvPlace = { city: null, region: null, country: null, lines: [] };
void _shape;
