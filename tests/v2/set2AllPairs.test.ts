import { describe, expect, it } from "vitest";
import { SET2_KEYS_DIR, SET2_MANIFEST } from "@/lib/v2/set2";
import { allPairKeys, type ToolDeps } from "@/scripts/v2/set2Tools";

// CR-53 part D.3: `npm run v2:set2:key -- --all-pairs` writes the empty pair key of every pair of the set file (one `rN TODO` row for each requirement of its ad key), for the reviewer to fill in.
// It needs each ad's key to list its requirements first (a pair key has one row for each), so it writes the pairs of the ads that are filled in, says which ads are not, never overwrites a key, and
// refuses a folder git would track. No AI call, no network, no real file. Every text is invented.
//
// HAND-WORKED: the set file lists ads s2-01 and s2-02 and the pairs S01 (owner x s2-01), S02 (cv-x x s2-01), S03 (owner x s2-02), S04 (cv-y x s2-02). The key of s2-01 lists 2 requirements; the key of s2-02
// has no requirement yet (as `v2:set2:key --ad` writes it). So S01 and S02 are written with rows r1 and r2; S03 and S04 are not written, and s2-02 is named as not filled in. Run again with s2-02 filled in
// (3 requirements): S03 and S04 are written with r1, r2, r3, and S01 and S02 are left as they are (4 pairs in all, none overwritten).

const MANIFEST = JSON.stringify({
  ads: [{ id: "s2-01", country: "US" }, { id: "s2-02", country: "GB" }],
  cvs: [{ id: "owner", file: "o", role: "owner" }, { id: "cv-x", file: "x", role: "states" }, { id: "cv-y", file: "y", role: "silent" }],
  pairs: [{ id: "S01", cv: "owner", ad: "s2-01" }, { id: "S02", cv: "cv-x", ad: "s2-01" }, { id: "S03", cv: "owner", ad: "s2-02" }, { id: "S04", cv: "cv-y", ad: "s2-02" }],
});
const KEY = (id: string, rows: string) => `ad: ${id}\nlang: en\nkind: junior-product\nread: x\n${rows}`;

function world(files: Record<string, string>, ignored = true) {
  const out: string[] = [];
  const err: string[] = [];
  const deps: ToolDeps = {
    args: ["--all-pairs"],
    read: (p) => files[p] ?? null,
    write: (p, t) => void (files[p] = t),
    isIgnored: () => ignored,
    out: (t) => void out.push(t),
    err: (t) => void err.push(t),
  };
  return { deps, out: () => out.join(""), err: () => err.join("") };
}
const base = () => ({ [SET2_MANIFEST]: MANIFEST, [`${SET2_KEYS_DIR}/ads/s2-01.key.txt`]: KEY("s2-01", "m|tool|alpha\nn|tool|beta\n"), [`${SET2_KEYS_DIR}/ads/s2-02.key.txt`]: KEY("s2-02", "") });

describe("CR-53 D.3: all pair keys from the set file", () => {
  it("AP1: it writes the pairs of the ads that are filled in, with one TODO row for each requirement, and names the ads that are not", () => {
    const files: Record<string, string> = base();
    const w = world(files);
    expect(allPairKeys(w.deps)).toBe(0);
    expect(files[`${SET2_KEYS_DIR}/pairs/S01.key.txt`]).toContain("pair: S01\ncv: owner\nad: s2-01\nr1 TODO\nr2 TODO\n");
    expect(files[`${SET2_KEYS_DIR}/pairs/S02.key.txt`]).toContain("pair: S02\ncv: cv-x\nad: s2-01\nr1 TODO\nr2 TODO\n");
    expect(files[`${SET2_KEYS_DIR}/pairs/S03.key.txt`]).toBeUndefined();
    expect(files[`${SET2_KEYS_DIR}/pairs/S04.key.txt`]).toBeUndefined();
    expect(w.out()).toContain("2 pair keys written");
    expect(w.out()).toContain("s2-02: the ad key is not filled in yet (2 pairs wait)");
  });
  it("AP2: a second run, with the other ad filled in, writes only what is missing and overwrites nothing", () => {
    const files: Record<string, string> = base();
    allPairKeys(world(files).deps);
    files[`${SET2_KEYS_DIR}/pairs/S01.key.txt`] = "pair: S01\ncv: owner\nad: s2-01\nr1 met L2\nr2 missing\n"; // the reviewer has filled it in
    files[`${SET2_KEYS_DIR}/ads/s2-02.key.txt`] = KEY("s2-02", "m|tool|a\nm|tool|b\nt|experience|c\n");
    const w = world(files);
    expect(allPairKeys(w.deps)).toBe(0);
    expect(files[`${SET2_KEYS_DIR}/pairs/S01.key.txt`]).toBe("pair: S01\ncv: owner\nad: s2-01\nr1 met L2\nr2 missing\n");
    expect(files[`${SET2_KEYS_DIR}/pairs/S03.key.txt`]).toContain("r1 TODO\nr2 TODO\nr3 TODO\n");
    expect(files[`${SET2_KEYS_DIR}/pairs/S04.key.txt`]).toContain("pair: S04\ncv: cv-y\nad: s2-02\n");
    expect(w.out()).toContain("2 pair keys written");
    expect(w.out()).toContain("2 were already there");
  });
  it("AP3: no set file, an unreadable set file, or a folder git would track: nothing is written", () => {
    const none: Record<string, string> = {};
    const a = world(none);
    expect(allPairKeys(a.deps)).toBe(1);
    expect(a.err()).toContain("set file");
    const bad: Record<string, string> = { [SET2_MANIFEST]: "{" };
    expect(allPairKeys(world(bad).deps)).toBe(1);
    const files: Record<string, string> = base();
    const t = world(files, false);
    expect(allPairKeys(t.deps)).toBe(1);
    expect(t.err()).toContain("Refused: git would track");
    expect(Object.keys(files).filter((f) => f.includes("/pairs/"))).toEqual([]);
  });
});
