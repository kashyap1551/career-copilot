import { describe, expect, it } from "vitest";
import { decideLogistics, type AdLogistics, type CvLogistics } from "@/lib/v2/logisticsRule";

// CR-58 part B: a city that was renamed is one city, whichever of its two names the ad or the CV uses. The list is the round's, eight pairs, and nothing else: no table of cities, no guessing of a
// country. Made after the SET-2 keys were written and before any SET-2 answer was seen. No AI call, no network, no file. Public city names only.
//
// HAND-WORKED from the place rule (docs/rounds/CR-52.md part B) and the round's list:
//  Bangalore against Bengaluru, same country: one city -> met.
//  Bangalore against Mumbai, same country: two cities -> partly.
//  Bangalore against London: another country -> missing.

const ad = (city: string | null, country: string | null, region: string | null = null): AdLogistics => ({ kinds: ["place"], mode: "on_site", places: [{ city, region, country, nearby: false }], hoursMin: null, hoursMax: null, durationWeeks: null, start: null, contract: null, permitCountry: null, otherKind: null });
const cv = (city: string | null, country: string | null, region: string | null = null): CvLogistics => ({ place: { city, region, country, lines: ["L1"] }, availability: [], permits: [] });
const status = (a: AdLogistics, c: CvLogistics) => decideLogistics(a, c).status;

describe("CN1 the three cases of the round", () => {
  it("CN1a Bangalore against Bengaluru in the same country is met, and the CV line of the place is the evidence", () => {
    const r = decideLogistics(ad("Bangalore", "IN"), cv("Bengaluru", "IN"));
    expect(r.status).toBe("met");
    expect(r.lines).toEqual(["L1"]);
  });
  it("CN1b Bangalore against Mumbai is partly", () => {
    expect(status(ad("Bangalore", "IN"), cv("Mumbai", "IN"))).toBe("partly");
  });
  it("CN1c Bangalore against London is missing", () => {
    expect(status(ad("Bangalore", "IN"), cv("London", "GB"))).toBe("missing");
  });
});

describe("CN2 every pair of the list, in both directions", () => {
  const pairs: [string, string, string][] = [
    ["Bangalore", "Bengaluru", "IN"],
    ["Bombay", "Mumbai", "IN"],
    ["Madras", "Chennai", "IN"],
    ["Calcutta", "Kolkata", "IN"],
    ["Gurgaon", "Gurugram", "IN"],
    ["Kiev", "Kyiv", "UA"],
    ["Peking", "Beijing", "CN"],
    ["Saigon", "Ho Chi Minh City", "VN"],
  ];
  it.each(pairs)("CN2 %s and %s are one city", (a, b, country) => {
    expect(status(ad(a, country), cv(b, country))).toBe("met");
    expect(status(ad(b, country), cv(a, country))).toBe("met");
  });
});

describe("CN3 case, accents and spacing are left out, as before", () => {
  it("CN3a another writing of either name is still the same city", () => {
    expect(status(ad("bangalore", "IN"), cv("  BENGALŪRU ", "IN"))).toBe("met");
    expect(status(ad("SAIGON", "VN"), cv("Ho  Chi Minh   city", "VN"))).toBe("met");
  });
});

describe("CN4 nothing else changes", () => {
  it("CN4a two renamed cities are not each other: Bombay against Chennai is partly", () => {
    expect(status(ad("Bombay", "IN"), cv("Chennai", "IN"))).toBe("partly");
  });
  it("CN4b no country is guessed from the city: a CV with no country is can't tell", () => {
    expect(status(ad("Bangalore", "IN"), cv("Bengaluru", null))).toBe("cant_tell");
  });
  it("CN4c another country stays missing, whatever the city is called", () => {
    expect(status(ad("Bangalore", "IN"), cv("Bengaluru", "US"))).toBe("missing");
  });
  it("CN4d an ad place with no country: the same city under its other name is met, as the same name is", () => {
    expect(status(ad("Bangalore", null), cv("Bengaluru", "IN"))).toBe("met");
  });
  it("CN4e a name inside a longer one is not mapped", () => {
    expect(status(ad("Bangalore", "IN"), cv("Bengaluru Rural", "IN"))).toBe("partly");
  });
  it("CN4f the list is for cities only: a region is compared as written", () => {
    expect(status(ad(null, "IN", "Bombay"), cv("Pune", "IN", "Mumbai"))).toBe("partly");
  });
});
