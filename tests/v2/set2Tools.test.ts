import { describe, expect, it } from "vitest";
import { parseAdKey, parsePairKey } from "@/lib/v2/keys";
import { parseManifest, setProblems, SET2_MIN, type Set2Manifest } from "@/lib/v2/set2";
import { addAd, keyTemplate, type ToolDeps } from "@/scripts/v2/set2Tools";

// CR-52 part E: the plan's rules for the set (docs/v2/SET-2-PLAN.md) and the two helper commands: one adds an ad from a local text file into the git-ignored ads folder and refuses a path git would track; one
// writes an empty key file, for an ad or for a pair, in the existing key format. No AI call, no network, no real file: every file is in memory, and "git ignores it" is a stand-in. Every text is invented.
//
// HAND-WORKED:
//  The set: 12 ads: 6 in Germany (DE), 2 each from US, GB, IN = 12; outside Germany 6 (>= 6), each of US, GB, IN has 2 (>= 2). Kinds: 3 distinct (>= 3). Ads with a must logistics row: 4 (>= 4).
//  CVs: one owner, one "states", one "silent". Pairs: 12 (>= 12), every ad and every CV in at least one.
//  Break it one way at a time and the plan names that one thing: 11 ads, 5 outside, a country with 1, 2 kinds, 3 with logistics, no owner, no "states", no "silent", 11 pairs, an ad or a CV in no pair.

const ids = (n: number) => Array.from({ length: n }, (_, i) => `s2-${String(i + 1).padStart(2, "0")}`);
const countries = ["DE", "DE", "DE", "DE", "DE", "DE", "US", "US", "GB", "GB", "IN", "IN"];
const good = (): Set2Manifest => ({
  ads: ids(12).map((id, i) => ({ id, country: countries[i] })),
  cvs: [
    { id: "owner", file: "x/owner.txt", role: "owner" },
    { id: "cv-a", file: "x/a.txt", role: "states" },
    { id: "cv-b", file: "x/b.txt", role: "silent" },
  ],
  pairs: ids(12).map((ad, i) => ({ id: `S${String(i + 1).padStart(2, "0")}`, cv: ["owner", "cv-a", "cv-b"][i % 3], ad })),
});
const kinds = (m: Set2Manifest, f: (i: number) => string) => Object.fromEntries(m.ads.map((a, i) => [a.id, f(i)]));
const logi = (m: Set2Manifest, n: number) => Object.fromEntries(m.ads.map((a, i) => [a.id, i < n]));

describe("T1 the plan's rules for the set", () => {
  const ok = () => setProblems(good(), kinds(good(), (i) => ["junior-product", "senior", "operations"][i % 3]), logi(good(), 4));
  it("T1a a set as the plan describes it has no problem", () => {
    expect(ok()).toEqual([]);
    expect(SET2_MIN).toEqual({ ads: 12, outside: 6, eachOf: 2, kinds: 3, withLogistics: 4, pairs: 12 });
  });
  it("T1b each rule names its own problem", () => {
    const m = good();
    const k = kinds(m, (i) => ["junior-product", "senior", "operations"][i % 3]);
    const some = (mm: Set2Manifest, kk = k, ll = logi(m, 4)) => setProblems(mm, kk, ll);
    expect(some({ ...m, ads: m.ads.slice(0, 11), pairs: m.pairs.filter((p) => p.ad !== "s2-12") }).join("|")).toMatch(/only 11 ads|has 11 ads/);
    expect(some({ ...m, ads: m.ads.map((a) => (a.country === "IN" ? { ...a, country: "DE" } : a)) }).join("|")).toMatch(/only 4 ads are from outside Germany/);
    expect(some({ ...m, ads: m.ads.map((a, i) => (i === 11 ? { ...a, country: "US" } : a)) }).join("|")).toMatch(/only 1 ads from IN/);
    expect(some(m, kinds(m, (i) => (i % 2 ? "senior" : "junior-product"))).join("|")).toMatch(/2 kinds/);
    expect(some(m, k, logi(m, 3)).join("|")).toMatch(/only 3 ads have a must-have logistics/);
    expect(some({ ...m, cvs: m.cvs.filter((c) => c.role !== "owner"), pairs: m.pairs.filter((p) => p.cv !== "owner") }).join("|")).toMatch(/exactly one CV with the role owner \(it has 0\)/);
    expect(some({ ...m, cvs: m.cvs.map((c) => (c.role === "states" ? { ...c, role: "silent" as const } : c)) }).join("|")).toMatch(/states a place and availability/);
    expect(some({ ...m, cvs: m.cvs.map((c) => (c.role === "silent" ? { ...c, role: "states" as const } : c)) }).join("|")).toMatch(/does not \(role "silent"\)/);
    expect(some({ ...m, pairs: m.pairs.slice(0, 11) }).join("|")).toMatch(/has 11 pairs/);
    expect(some({ ...m, pairs: m.pairs.map((p) => (p.ad === "s2-05" ? { ...p, ad: "s2-06" } : p)) }).join("|")).toMatch(/ad s2-05 is in no pair/);
    expect(some({ ...m, pairs: m.pairs.map((p) => (p.cv === "cv-b" ? { ...p, cv: "cv-a" } : p)) }).join("|")).toMatch(/CV cv-b is in no pair/);
  });
});

describe("T2 the set file", () => {
  it("T2a it is read and checked for shape, ids and links", () => {
    expect(parseManifest(JSON.stringify(good()))).toEqual(good());
    expect(() => parseManifest("{")).toThrow(/not valid JSON/);
    expect(() => parseManifest("{}")).toThrow(/"ads", "cvs" and "pairs"/);
    const bad = (f: (m: Set2Manifest) => unknown) => () => parseManifest(JSON.stringify(f(good())));
    expect(bad((m) => ({ ...m, ads: [{ id: "ad-01", country: "DE" }] }))).toThrow(/looks like s2-01/);
    expect(bad((m) => ({ ...m, ads: [{ id: "s2-01", country: "Germany" }] }))).toThrow(/two-letter ISO code/);
    expect(bad((m) => ({ ...m, cvs: [{ id: "x", file: "f", role: "boss" }] }))).toThrow(/role/);
    expect(bad((m) => ({ ...m, pairs: [{ id: "P1", cv: "owner", ad: "s2-01" }] }))).toThrow(/looks like S01/);
    expect(bad((m) => ({ ...m, pairs: [{ id: "S01", cv: "nobody", ad: "s2-01" }] }))).toThrow(/there is no CV nobody/);
    expect(bad((m) => ({ ...m, pairs: [{ id: "S01", cv: "owner", ad: "s2-99" }] }))).toThrow(/there is no ad s2-99/);
    expect(bad((m) => ({ ...m, ads: [...m.ads, m.ads[0]] }))).toThrow(/ad id s2-01 is used twice/);
  });
});

function world(files: Record<string, string> = {}, ignored: (p: string) => boolean = (p) => p.startsWith("fixtures/") || p.startsWith("local-data/")) {
  const out: string[] = [];
  const written: string[] = [];
  const deps = (args: string[]): ToolDeps => ({
    args,
    read: (p) => files[p] ?? null,
    write: (p, t) => {
      files[p] = t;
      written.push(p);
    },
    isIgnored: ignored,
    out: (t) => void out.push(t),
    err: (t) => void out.push(t),
  });
  return { files, out: () => out.join(""), written, deps };
}

describe("T3 add an ad from a local text file", () => {
  const text = "An invented ad.\n\nYou know Excel.\n";
  it("T3a it copies the text to the ads folder, says how long it is, and never prints it", () => {
    const w = world({ "/home/me/ad.txt": text });
    expect(addAd(w.deps(["--id", "s2-01", "--file", "/home/me/ad.txt"]))).toBe(0);
    expect(w.files["fixtures/real-ads/s2-01.txt"]).toBe("An invented ad.\n\nYou know Excel.\n");
    expect(w.out()).toContain("s2-01");
    expect(w.out()).toContain(`${text.length - 1} characters`); // the text is trimmed at its end and one line break is added
    expect(w.out()).not.toContain("An invented ad");
  });
  it("T3b it refuses an id that is not s2-NN (nothing written)", () => {
    for (const id of ["s2-1", "ad-01", "../x", "S2-01", ""]) {
      const w = world({ "/a.txt": text });
      expect(addAd(w.deps(["--id", id, "--file", "/a.txt"]))).toBe(1);
      expect(w.written).toEqual([]);
    }
  });
  it("T3c it refuses a source that is missing or empty, and a missing argument", () => {
    const w = world({ "/empty.txt": "  \n" });
    expect(addAd(w.deps(["--id", "s2-01", "--file", "/none.txt"]))).toBe(1);
    expect(addAd(w.deps(["--id", "s2-01", "--file", "/empty.txt"]))).toBe(1);
    expect(addAd(w.deps(["--id", "s2-01"]))).toBe(1);
    expect(addAd(w.deps([]))).toBe(1);
    expect(w.written).toEqual([]);
  });
  it("T3d it never overwrites an ad that is there", () => {
    const w = world({ "/a.txt": text, "fixtures/real-ads/s2-01.txt": "kept" });
    expect(addAd(w.deps(["--id", "s2-01", "--file", "/a.txt"]))).toBe(1);
    expect(w.files["fixtures/real-ads/s2-01.txt"]).toBe("kept");
  });
  it("T3e it refuses a folder that git would track, before it writes anything", () => {
    const w = world({ "/a.txt": text }, (p) => p.startsWith("fixtures/real-ads/"));
    expect(addAd(w.deps(["--id", "s2-01", "--file", "/a.txt", "--dir", "docs"]))).toBe(1);
    expect(addAd(w.deps(["--id", "s2-01", "--file", "/a.txt", "--dir", "fixtures/known-cases"]))).toBe(1);
    expect(w.written).toEqual([]);
    expect(w.out()).toMatch(/git would track/);
    expect(addAd(w.deps(["--id", "s2-01", "--file", "/a.txt"]))).toBe(0); // the default folder is ignored
  });
});

describe("T4 an empty key file for the reviewer to fill in, in the existing key format", () => {
  it("T4a an ad key: the ad's id and the lines to fill; the reader refuses it until it is filled", () => {
    const w = world();
    expect(keyTemplate(w.deps(["--ad", "s2-01"]))).toBe(0);
    const t = w.files["fixtures/answer-keys/v2-set2/ads/s2-01.key.txt"];
    expect(t).toMatch(/^ad: s2-01$/m);
    for (const head of ["lang:", "kind:", "read:"]) expect(t).toContain(`\n${head}`);
    expect(t).toMatch(/^# /m);
    expect(() => parseAdKey(t)).toThrow(/lang must be en or de/);
    const filled = t.replace(/^lang:.*$/m, "lang: en").replace(/^kind:.*$/m, "kind: senior").replace(/^read:.*$/m, "read: x") + "m|tool|Excel\nm|logistics|Berlin\n";
    expect(parseAdKey(filled).requirements.map((r) => r.type)).toEqual(["tool", "logistics"]);
  });
  it("T4b an ad key may be started with its language and kind", () => {
    const w = world();
    expect(keyTemplate(w.deps(["--ad", "s2-02", "--lang", "en", "--kind", "junior-product"]))).toBe(0);
    const t = w.files["fixtures/answer-keys/v2-set2/ads/s2-02.key.txt"];
    expect(t).toMatch(/^lang: en$/m);
    expect(t).toMatch(/^kind: junior-product$/m);
    expect(() => parseAdKey(t)).toThrow(/no requirements/);
  });
  it("T4c a pair key: one row for each requirement of the filled ad key, each to fill; the reader refuses it until it is", () => {
    const w = world({ "fixtures/answer-keys/v2-set2/ads/s2-01.key.txt": "ad: s2-01\nlang: en\nkind: senior\nread: x\nm|tool|Excel\nm|logistics|Berlin\nt|experience|Plan\n" });
    expect(keyTemplate(w.deps(["--pair", "S01", "--cv", "owner", "--ad", "s2-01"]))).toBe(0);
    const t = w.files["fixtures/answer-keys/v2-set2/pairs/S01.key.txt"];
    expect(t).toMatch(/^pair: S01$/m);
    expect(t).toMatch(/^cv: owner$/m);
    expect(t).toMatch(/^ad: s2-01$/m);
    expect(t.match(/^r\d+ TODO$/gm)).toEqual(["r1 TODO", "r2 TODO", "r3 TODO"]);
    const ad = parseAdKey(w.files["fixtures/answer-keys/v2-set2/ads/s2-01.key.txt"]);
    expect(() => parsePairKey(t, ad)).toThrow(/unknown status "TODO" for r1/);
    const filled = t.replace("r1 TODO", "r1 met L2").replace("r2 TODO", "r2 cant_tell").replace("r3 TODO", "r3 missing");
    expect(parsePairKey(filled, ad).rows.map((r) => r.status)).toEqual(["met", "cant_tell", "missing"]);
  });
  it("T4d a pair key needs the ad key first, and a filled one", () => {
    const w = world();
    expect(keyTemplate(w.deps(["--pair", "S01", "--cv", "owner", "--ad", "s2-01"]))).toBe(1);
    expect(w.out()).toMatch(/write the ad key first/i);
    expect(keyTemplate(w.deps(["--ad", "s2-01"]))).toBe(0);
    expect(keyTemplate(w.deps(["--pair", "S01", "--cv", "owner", "--ad", "s2-01"]))).toBe(1); // the empty template does not parse
    expect(w.written).toEqual(["fixtures/answer-keys/v2-set2/ads/s2-01.key.txt"]);
  });
  it("T4e it never overwrites a key that is there", () => {
    const w = world({ "fixtures/answer-keys/v2-set2/ads/s2-01.key.txt": "filled" });
    expect(keyTemplate(w.deps(["--ad", "s2-01"]))).toBe(1);
    expect(w.files["fixtures/answer-keys/v2-set2/ads/s2-01.key.txt"]).toBe("filled");
  });
  it("T4f it refuses a key folder that git would track, and bad ids or missing arguments", () => {
    const w = world({}, () => false);
    expect(keyTemplate(w.deps(["--ad", "s2-01"]))).toBe(1);
    expect(w.out()).toMatch(/git would track/);
    const w2 = world();
    expect(keyTemplate(w2.deps(["--ad", "ad-01"]))).toBe(1);
    expect(keyTemplate(w2.deps(["--pair", "P01", "--cv", "owner", "--ad", "s2-01"]))).toBe(1);
    expect(keyTemplate(w2.deps(["--pair", "S01", "--ad", "s2-01"]))).toBe(1);
    expect(keyTemplate(w2.deps([]))).toBe(1);
    expect(w2.written).toEqual([]);
  });
});
