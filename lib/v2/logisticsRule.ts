// CR-52 part B: the logistics rule, written by the reviewer before any new run (docs/rounds/CR-52.md part B). For every requirement the ad reading marks as logistics, plain code decides the
// status from facts the two readings give; the model gives no status for these rows. Pure: no AI, no network, no table of cities (the country of a city comes from the reading, as an ISO code,
// because the product is global). The one list is CITY_ALIASES (CR-58): eight cities that have another official name. It runs AFTER the readings, in the one place the matching answer is checked (lib/v2/cantTellRule.ts, option `logistics`).
//
//  Kinds: place, hours, duration, start date, contract, work permit, other (travel, driving licence and the like).
//  1. Place.  Remote with no place named: it asks nothing of the person, so it is a CONDITION of the job, never met (CR-66; it was met until then). Remote within a region or country: met if the CV's country is in it, missing if the CV clearly gives a place outside it, can't tell if the CV gives no
//     place. On-site or hybrid: the same city, or inside the area the ad names ("Berlin or nearby", or a region): met; the same country, another city: partly; another country: missing.
//     Several places: the best one counts. The CV gives no place, or one that cannot be placed in a country: can't tell. An ad that gives no mode but a place is read as on-site.
//     "Inside the area" needs a fact in the readings: the ad place says nearby (or names only a region) and the CV's region is the same region. Nothing else is guessed.
//  2. Hours, duration, start date, contract: met when the CV states availability that covers the requirement, missing when it states availability that conflicts, can't tell when the CV is silent.
//     Never inferred from being a student, from the degree, or from the CV's dates.
//       hours: both are ranges; met when one covers the other, partly when they overlap without one covering the other (CR-53; it was can't tell in CR-52), missing when they share no hour.
//       duration (weeks): met when the CV can stay at least as long as the ad asks, missing when it states less.
//       start: "asap" or a month (a year is needed on both sides to compare two months); the rule has no clock, so an ad that starts at once and a dated CV give can't tell.
//       contract: the same kind is met, another kind missing.
//  3. Work permit: met only when the CV states it for the country (or any, when the ad names none), missing only when the CV states the opposite, otherwise can't tell. It is never worked out from
//     anything else about the person: this module has no field for it, and a test reads this file to keep it so.
//  4. Other kinds: as hours: stated means compare, silent means can't tell.
//  5. One requirement with several kinds: missing if any part is missing; otherwise the place's status when the place is among the kinds and known; otherwise (no place among the kinds), met when
//     every part is met, partly when every part is met or partly and one is partly, can't tell when one part is silent. (CR-53: the reviewer's answer to CR-52's questions 1 and 2; the
//     partly case with no place is Claude Code's reading of "overlaps without covering is partly", put to the reviewer in docs/rounds/CR-53-report.md.)
//  6. The verdict (lib/v2/verdict.ts, not changed): a can't-tell logistics row is no blocker; a missing logistics must-have stays one.
//  7. CR-66, proof: a met or partly shows the CV lines it rests on. A remote place that names no place is left out of the kinds; when nothing else is asked, the row is a condition. When any part that is
//     met or partly has no CV line, the result has NO lines, and the one gate after the rules (lib/v2/cantTellRule.ts) refuses it.

export const LOGISTICS_KINDS = ["place", "hours", "duration", "start", "contract", "permit", "other"] as const;
export const MODES = ["on_site", "hybrid", "remote"] as const;
export const CONTRACTS = ["permanent", "fixed_term", "internship", "working_student", "freelance", "other"] as const;
export const OTHER_KINDS = ["driving_licence", "travel", "relocation", "shifts", "other"] as const;
export type LogisticsKind = (typeof LOGISTICS_KINDS)[number];
export type LogisticsStatus = "met" | "partly" | "missing" | "cant_tell";

// What the ad reading gives for one requirement of type logistics. Every field is there; what the requirement is not about is null (or empty).
export type AdPlace = { city: string | null; region: string | null; country: string | null; nearby: boolean }; // country: an ISO 3166 code
export type AdLogistics = {
  kinds: LogisticsKind[];
  mode: (typeof MODES)[number] | null;
  places: AdPlace[];
  hoursMin: number | null;
  hoursMax: number | null;
  durationWeeks: number | null; // the least time the ad asks for
  start: string | null; // "YYYY-MM-DD", "YYYY-MM", "MM" (a month with no year) or "asap"
  contract: (typeof CONTRACTS)[number] | null;
  permitCountry: string | null;
  otherKind: (typeof OTHER_KINDS)[number] | null;
};

// What the CV reading gives. Where the person is based now, what the CV states about availability, and the permits it states. Each fact has the CV lines that state it.
export type CvPlace = { city: string | null; region: string | null; country: string | null; lines: string[] };
export type CvAvailability = {
  hoursMin: number | null;
  hoursMax: number | null;
  start: string | null;
  durationWeeks: number | null;
  contract: (typeof CONTRACTS)[number] | null;
  otherKind: (typeof OTHER_KINDS)[number] | null;
  holds: boolean; // for otherKind: true if the CV says the person has it or is willing, false if it says the opposite
  lines: string[];
};
export type CvPermit = { country: string | null; holds: boolean; lines: string[] };
export type CvLogistics = { place: CvPlace | null; availability: CvAvailability[]; permits: CvPermit[] };

// DRAFT wording (docs/v2/DRAFT-SENTENCES.md): shown to no person yet, only the scripts use it, and a new or changed sentence is DRAFT until the owner approves it.
export const LOGISTICS_REASONS: Record<LogisticsStatus, string> = {
  met: "Your CV states this and it fits.",
  partly: "Your CV places you in the same country, not in the place the ad asks for.",
  missing: "Your CV states something that does not fit this.",
  cant_tell: "Your CV does not say.",
};

// CR-53: DRAFT too, for a partly that comes from the hours (the CV states hours that overlap the ad's without covering them).
export const HOURS_PARTLY_REASON = "Your CV states hours that fit only in part.";

type Part = { status: LogisticsStatus; lines: string[] };
export type LogisticsResult = { status: LogisticsStatus; parts: { kind: LogisticsKind; status: LogisticsStatus }[]; lines: string[]; reason: string; condition: boolean };

const RANK: Record<LogisticsStatus, number> = { met: 3, partly: 2, cant_tell: 1, missing: 0 };
const NOTHING: Part = { status: "cant_tell", lines: [] };
// the highest status; of two that are equal, the one that has a CV line (CR-66)
const better = (a: Part, b: Part): boolean => RANK[b.status] > RANK[a.status] || (RANK[b.status] === RANK[a.status] && a.lines.length === 0 && b.lines.length > 0);
const best = (parts: Part[]): Part => parts.reduce((a, b) => (better(a, b) ? b : a), parts[0] ?? NOTHING);

// a text compared with case, accents and spacing left out ("München" and " MUNCHEN " are the same city)
const fold = (s: string | null): string | null => {
  if (s === null) return null;
  const t = s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ß/g, "ss").replace(/\s+/g, " ").trim();
  return t === "" ? null : t;
};
const same = (a: string | null, b: string | null): boolean => fold(a) !== null && fold(a) === fold(b);
// CR-58: a city that has another official name is compared under one of the two, so either name finds either. This short list and nothing else, for cities only (never regions): no table of
// cities, no guessing of a country. Written after the SET-2 keys and before any SET-2 answer was seen (docs/rounds/CR-58.md part B). Both sides are written folded: lower case, no accents.
const CITY_ALIASES = new Map<string, string>([
  ["bangalore", "bengaluru"],
  ["bombay", "mumbai"],
  ["madras", "chennai"],
  ["calcutta", "kolkata"],
  ["gurgaon", "gurugram"],
  ["kiev", "kyiv"],
  ["peking", "beijing"],
  ["saigon", "ho chi minh city"],
]);
const cityKey = (s: string | null): string | null => {
  const t = fold(s);
  return t === null ? null : (CITY_ALIASES.get(t) ?? t);
};
const sameCity = (a: string | null, b: string | null): boolean => cityKey(a) !== null && cityKey(a) === cityKey(b);
const iso = (c: string | null): string | null => (c === null || c.trim() === "" ? null : c.trim().toUpperCase());

// ---- place -----------------------------------------------------------------------------------------------------------------------------------------

function onSite(p: AdPlace, cv: CvPlace, cvCountry: string): Part {
  const country = iso(p.country);
  if (country !== null && country !== cvCountry) return { status: "missing", lines: cv.lines };
  const area = (fold(p.city) === null || p.nearby) && same(p.region, cv.region);
  if (sameCity(p.city, cv.city) || area) return { status: "met", lines: cv.lines };
  if (fold(p.city) === null && fold(p.region) === null && country === cvCountry) return { status: "met", lines: cv.lines }; // a country alone is the area
  if (country === null) return NOTHING; // no country on the ad's side and not the same city: nothing to compare
  return { status: "partly", lines: cv.lines };
}

function remote(p: AdPlace, cv: CvPlace, cvCountry: string): Part {
  const country = iso(p.country);
  if (country !== cvCountry) return { status: "missing", lines: cv.lines };
  if (fold(p.region) === null) return { status: "met", lines: cv.lines };
  if (fold(cv.region) === null) return NOTHING;
  return { status: same(p.region, cv.region) ? "met" : "missing", lines: cv.lines };
}

const placesGiven = (ad: AdLogistics): AdPlace[] => ad.places.filter((p) => fold(p.city) !== null || fold(p.region) !== null || iso(p.country) !== null);

// CR-66: remote work that names no place asks nothing of the person
const asksNothing = (ad: AdLogistics, kind: LogisticsKind): boolean => kind === "place" && ad.mode === "remote" && placesGiven(ad).length === 0;

function placePart(ad: AdLogistics, cv: CvLogistics): Part {
  const places = placesGiven(ad);
  const mode = ad.mode ?? "on_site";
  if (places.length === 0) return NOTHING;
  const cvCountry = cv.place === null ? null : iso(cv.place.country);
  if (cv.place === null || cvCountry === null) return NOTHING;
  if (mode === "remote") {
    const withCountry = places.filter((p) => iso(p.country) !== null);
    return withCountry.length === 0 ? NOTHING : best(withCountry.map((p) => remote(p, cv.place!, cvCountry)));
  }
  return best(places.map((p) => onSite(p, cv.place!, cvCountry)));
}

// ---- the other kinds ---------------------------------------------------------------------------------------------------------------------------------

function hoursPart(ad: AdLogistics, cv: CvLogistics): Part {
  if (ad.hoursMin === null && ad.hoursMax === null) return NOTHING;
  const aLo = ad.hoursMin ?? 0;
  const aHi = ad.hoursMax ?? Infinity;
  const parts = cv.availability
    .filter((a) => a.hoursMin !== null || a.hoursMax !== null)
    .map((a): Part => {
      const lo = a.hoursMin ?? 0;
      const hi = a.hoursMax ?? Infinity;
      if (Math.max(lo, aLo) > Math.min(hi, aHi)) return { status: "missing", lines: a.lines };
      const covers = (lo <= aLo && hi >= aHi) || (aLo <= lo && aHi >= hi);
      return { status: covers ? "met" : "partly", lines: a.lines }; // CR-53: overlapping without covering is partly (it was can't tell in CR-52)
    });
  return best(parts);
}

function durationPart(ad: AdLogistics, cv: CvLogistics): Part {
  const asked = ad.durationWeeks;
  if (asked === null) return NOTHING;
  return best(cv.availability.filter((a) => a.durationWeeks !== null).map((a): Part => ({ status: a.durationWeeks! >= asked ? "met" : "missing", lines: a.lines })));
}

type When = { asap: true } | { asap: false; year: number | null; month: number };
function when(s: string | null): When | null {
  const t = fold(s);
  if (t === null) return null;
  if (t === "asap" || t === "now" || t === "immediately") return { asap: true };
  const full = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(t);
  if (full) return { asap: false, year: Number(full[1]), month: Number(full[2]) };
  const month = /^(\d{1,2})$/.exec(t);
  return month ? { asap: false, year: null, month: Number(month[1]) } : null;
}

function startPart(ad: AdLogistics, cv: CvLogistics): Part {
  const asked = when(ad.start);
  if (asked === null) return NOTHING;
  return best(
    cv.availability.flatMap((a): Part[] => {
      const have = when(a.start);
      if (have === null) return [];
      if (have.asap) return [{ status: "met", lines: a.lines }]; // available at once covers any start
      if (asked.asap || asked.year === null || have.year === null) return [{ status: "cant_tell", lines: [] }];
      return [{ status: have.year * 12 + have.month <= asked.year * 12 + asked.month ? "met" : "missing", lines: a.lines }];
    }),
  );
}

function contractPart(ad: AdLogistics, cv: CvLogistics): Part {
  if (ad.contract === null || ad.contract === "other") return NOTHING;
  return best(cv.availability.filter((a) => a.contract !== null && a.contract !== "other").map((a): Part => ({ status: a.contract === ad.contract ? "met" : "missing", lines: a.lines })));
}

function otherPart(ad: AdLogistics, cv: CvLogistics): Part {
  if (ad.otherKind === null || ad.otherKind === "other") return NOTHING;
  return best(cv.availability.filter((a) => a.otherKind === ad.otherKind).map((a): Part => ({ status: a.holds ? "met" : "missing", lines: a.lines })));
}

function permitPart(ad: AdLogistics, cv: CvLogistics): Part {
  const want = iso(ad.permitCountry);
  const stated = cv.permits.filter((p) => want === null || iso(p.country) === want);
  const yes = stated.filter((p) => p.holds);
  const no = stated.filter((p) => !p.holds);
  if (yes.length > 0 && no.length > 0) return NOTHING; // the CV says both: nothing to rely on
  if (yes.length > 0) return { status: "met", lines: yes.flatMap((p) => p.lines) };
  if (no.length > 0) return { status: "missing", lines: no.flatMap((p) => p.lines) };
  return NOTHING;
}

const PARTS: Record<LogisticsKind, (ad: AdLogistics, cv: CvLogistics) => Part> = {
  place: placePart,
  hours: hoursPart,
  duration: durationPart,
  start: startPart,
  contract: contractPart,
  permit: permitPart,
  other: otherPart,
};

// The status of one requirement of type logistics, from what the ad reading says it is about and what the CV reading states.
export function decideLogistics(ad: AdLogistics, cv: CvLogistics): LogisticsResult {
  const listed = [...new Set(ad.kinds)];
  const kinds = listed.filter((kind) => !asksNothing(ad, kind));
  if (listed.length > 0 && kinds.length === 0) return { status: "cant_tell", parts: [], lines: [], reason: "", condition: true };
  const parts = kinds.map((kind) => ({ kind, ...PARTS[kind](ad, cv) }));
  const statuses = parts.map((p) => p.status);
  const placeStatus = parts.find((p) => p.kind === "place")?.status ?? null;
  let status: LogisticsStatus;
  if (parts.length === 0) status = "cant_tell";
  else if (statuses.includes("missing")) status = "missing";
  else if (placeStatus !== null && placeStatus !== "cant_tell") status = placeStatus;
  else if (placeStatus === null && !statuses.includes("cant_tell")) status = statuses.includes("partly") ? "partly" : "met";
  else status = "cant_tell";
  const unproven = parts.some((p) => (p.status === "met" || p.status === "partly") && p.lines.length === 0);
  const lines = unproven ? [] : [...new Set(parts.filter((p) => p.status !== "cant_tell").flatMap((p) => p.lines))];
  const reason = status === "partly" && placeStatus !== "partly" ? HOURS_PARTLY_REASON : LOGISTICS_REASONS[status]; // a partly that does not come from the place comes from the hours
  return { status, parts: parts.map((p) => ({ kind: p.kind, status: p.status })), lines, reason, condition: false };
}
