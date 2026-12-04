import { describe, expect, it } from "vitest";
import { roadmapBox } from "@/app/roadmap";
import { skills } from "@/fixtures/skills";
import { buildProfile, initialConfirm } from "@/lib/cv/profile";
import type { CvSkill } from "@/lib/engine/fromCv";
import { EXCEL, INTAKE, job, KOMBUCHA, LINES, P, SQL, WOUND } from "./support/evidenceFixtures";

// CR-N2 A: the "What to learn" box across DIFFERENT saved ads, with kept unlisted skills that match only LATER ads. Each ad's engine view adds its own
// same-name skills to its own profile; the box must count every ad against all of them. SN6 (tests/sameName.test.ts) uses four identical ads and so
// cannot see this. Invented data; every expected line below was worked out by hand before the test was run.
//
// The person, built by the page's own builder: SQL (CV line 2), and two kept skills that are not on our list: "Wound care" (line 3) and
// "Patient intake" (line 4). Nothing else is set.
const PROPOSALS: CvSkill[] = [
  ...P,
  { name: "Wound care", skillId: "new:wound-care", listed: false, line: 3, quote: "Dressed and monitored wounds", label: "named" },
  { name: "Patient intake", skillId: "new:patient-intake", listed: false, line: 4, quote: "Gave intake interviews", label: "named" },
];
const built = () => buildProfile(LINES, PROPOSALS, { ...initialConfirm(PROPOSALS), keptIds: ["sql", "new:wound-care", "new:patient-intake"] }, skills);

// Four different ads. By hand:
//   a1 SQL                                   -> SQL met                                          -> Strong
//   a2 SQL, Wound care                       -> both met (Wound care by the same name)           -> Strong
//   a3 Patient intake, Excel                 -> intake met by the same name, Excel missing       -> Good; Excel alone unlocks it
//   a4 Wound care, Patient intake; nice Kombucha (not kept) -> both musts met, 1 not judged      -> Strong
const ad = (id: string, title: string, requirements: Parameters<typeof job>[0]) => ({ id, job: { ...job(requirements), id, title } });
const A1 = ad("a1", "Desk Clerk", [SQL]);
const A2 = ad("a2", "Ward Assistant", [SQL, WOUND]);
const A3 = ad("a3", "Intake Clerk", [INTAKE, EXCEL]);
const A4 = ad("a4", "Night Helper", [WOUND, INTAKE, KOMBUCHA]);
const ADS = [A1, A2, A3, A4];

const GAPS = [
  "Skills you are missing across your 4 saved ads",
  "(Counted against the profile in use. Must-haves and nice-to-haves are counted apart.)",
  "Excel: must-have in 1 ad",
  "1 requirement in your saved ads is not in our skill list yet, so we could not judge it. It is not counted.",
];
const INTERNAL_ID = /\b(kept|new|ev|sent):/;

const orders = <T,>(items: T[]): T[][] => (items.length <= 1 ? [items] : items.flatMap((x, i) => orders(items.filter((_, j) => j !== i)).map((rest) => [x, ...rest])));

describe("CR-N2 A: kept skills that match only a later saved ad", () => {
  it("K0: the premise: both kept skills are on the built profile, and the first ad asks for neither", () => {
    expect(built().unlistedKept?.map((k) => k.skillId)).toEqual(["new:wound-care", "new:patient-intake"]);
    expect(A1.job.requirements).toEqual([SQL]);
  });

  it("K1: the gap list holds only Excel; no kept skill is listed as missing", () => {
    expect(roadmapBox(built(), ADS, skills, 4).partA).toEqual(GAPS);
  });

  it("K2: the roadmap: three ads already Strong, Excel unlocks the fourth, nothing blocked", () => {
    const box = roadmapBox(built(), ADS, skills, 4);
    expect(box.partB).toEqual([
      "Already Strong: 3 jobs (Desk Clerk, Brindle Clinic; Ward Assistant, Brindle Clinic; Night Helper, Brindle Clinic)",
      "Skills to build, in order:",
      "1. Excel: unlocks 1 job (Intake Clerk, Brindle Clinic). Total so far: 1 job.",
      "Blocked jobs: none",
    ]);
    expect(box.alreadyStrongIds).toEqual(["a1", "a2", "a4"]);
    expect(box.counted).toBe(4);
  });

  it("K3: in every one of the 24 orders of the four ads: no internal id on screen, the same gap list, the same three Strong ads", () => {
    const all = orders(ADS);
    expect(all).toHaveLength(24);
    for (const order of all) {
      const at = order.map((a) => a.id).join(" ");
      const box = roadmapBox(built(), order, skills, 4);
      expect([...box.partA, ...box.partB].filter((line) => INTERNAL_ID.test(line)), at).toEqual([]);
      expect(box.partA, at).toEqual(GAPS);
      expect([...box.alreadyStrongIds].sort(), at).toEqual(["a1", "a2", "a4"]);
    }
  });

  it("K4: below the threshold the gap list is the same", () => {
    expect(roadmapBox(built(), ADS, skills).partA).toEqual(GAPS);
  });

  it("K5: the profile handed in is not changed", () => {
    const b = built();
    const copy = structuredClone(b);
    roadmapBox(b, ADS, skills, 4);
    expect(b).toEqual(copy);
  });
});
