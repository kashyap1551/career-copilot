import { describe, expect, it } from "vitest";
import { alternatingPairs, parseManifest, setProblems } from "@/lib/v2/set2";

// CR-53 part A.3 (question 4): SET-2 has 24 pairs: each ad with the owner's CV and with one invented CV, alternating between the two invented CVs. Hand-worked:
// 12 ads s2-01 .. s2-12 and the CVs owner, cv-x, cv-y give the pairs S01 = owner x s2-01, S02 = cv-x x s2-01, S03 = owner x s2-02, S04 = cv-y x s2-02, S05 = owner x s2-03, S06 = cv-x x s2-03, ...
// so 24 pairs; each invented CV is in 6 of them; the 14 ads of the local draft give 28.

const ads = (n: number) => Array.from({ length: n }, (_, i) => `s2-${String(i + 1).padStart(2, "0")}`);

describe("CR-53 A.3: the pairs of SET-2", () => {
  it("P1: 12 ads give 24 pairs in the order owner, invented, owner, invented, ... with the invented CVs alternating", () => {
    const pairs = alternatingPairs(ads(12), "owner", ["cv-x", "cv-y"]);
    expect(pairs).toHaveLength(24);
    expect(pairs.slice(0, 6)).toEqual([
      { id: "S01", cv: "owner", ad: "s2-01" },
      { id: "S02", cv: "cv-x", ad: "s2-01" },
      { id: "S03", cv: "owner", ad: "s2-02" },
      { id: "S04", cv: "cv-y", ad: "s2-02" },
      { id: "S05", cv: "owner", ad: "s2-03" },
      { id: "S06", cv: "cv-x", ad: "s2-03" },
    ]);
  });
  it("P2: every ad has the owner's CV and exactly one invented CV; each invented CV is in half of the ads", () => {
    const pairs = alternatingPairs(ads(12), "owner", ["cv-x", "cv-y"]);
    for (const ad of ads(12)) {
      const cvs = pairs.filter((p) => p.ad === ad).map((p) => p.cv);
      expect(cvs).toHaveLength(2);
      expect(cvs[0]).toBe("owner");
      expect(["cv-x", "cv-y"]).toContain(cvs[1]);
    }
    expect(pairs.filter((p) => p.cv === "cv-x")).toHaveLength(6);
    expect(pairs.filter((p) => p.cv === "cv-y")).toHaveLength(6);
  });
  it("P3: 14 ads give 28 pairs, ids S01 to S28, none twice", () => {
    const pairs = alternatingPairs(ads(14), "owner", ["cv-x", "cv-y"]);
    expect(pairs).toHaveLength(28);
    expect(pairs[27]).toEqual({ id: "S28", cv: "cv-y", ad: "s2-14" });
    expect(new Set(pairs.map((p) => p.id)).size).toBe(28);
  });
  it("P4: the manifest of the draft is accepted and the plan's rules find nothing to complain about", () => {
    const list = ads(14);
    const countries = ["US", "US", "DE", "IN", "EU", "GB", "IN", "DE", "IN", "GB", "GB", "IN", "US", "GB"];
    const manifest = {
      ads: list.map((id, i) => ({ id, country: countries[i] })),
      cvs: [
        { id: "owner", file: "fixtures/private-cvs/owner-test.txt", role: "owner" },
        { id: "cv-x", file: "fixtures/synthetic-cvs/set2/cv-x-analyst.txt", role: "states" },
        { id: "cv-y", file: "fixtures/synthetic-cvs/set2/cv-y-graduate.txt", role: "silent" },
      ],
      pairs: alternatingPairs(list, "owner", ["cv-x", "cv-y"]),
    };
    const m = parseManifest(JSON.stringify(manifest));
    const kinds = Object.fromEntries(list.map((id, i) => [id, ["a", "b", "c"][i % 3]]));
    const logistics = Object.fromEntries(list.map((id, i) => [id, i < 6]));
    expect(setProblems(m, kinds, logistics)).toEqual([]);
  });
  it("P5: a list that is not at least 12 ads still gives its pairs, and the plan's rule says it is too few", () => {
    const m = parseManifest(JSON.stringify({ ads: ads(5).map((id) => ({ id, country: "US" })), cvs: [{ id: "owner", file: "f", role: "owner" }, { id: "cv-x", file: "f", role: "states" }, { id: "cv-y", file: "f", role: "silent" }], pairs: alternatingPairs(ads(5), "owner", ["cv-x", "cv-y"]) }));
    expect(m.pairs).toHaveLength(10);
    expect(setProblems(m, {}, {}).join(" ")).toMatch(/the set has 5 ads, at least 12 are needed/);
  });
});
