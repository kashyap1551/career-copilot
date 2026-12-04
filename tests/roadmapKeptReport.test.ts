import { describe, expect, it } from "vitest";
import { roadmapReport } from "@/app/roadmapReport";
import { skills } from "@/fixtures/skills";
import { buildProfile, initialConfirm } from "@/lib/cv/profile";
import type { CvSkill } from "@/lib/engine/fromCv";
import { EXCEL, INTAKE, job, KOMBUCHA, LINES, P, SQL, WOUND } from "./support/evidenceFixtures";

// CR-9 A: the same-name fix of CR-N2 A (tests/roadmapKept.test.ts) must hold in the roadmap report brought in from step-8.1, which shares the box's
// inputs. The same invented person and four ads as that file; the expected lines were worked out by hand before the test was run.
const PROPOSALS: CvSkill[] = [
  ...P,
  { name: "Wound care", skillId: "new:wound-care", listed: false, line: 3, quote: "Dressed and monitored wounds", label: "named" },
  { name: "Patient intake", skillId: "new:patient-intake", listed: false, line: 4, quote: "Gave intake interviews", label: "named" },
];
const built = () => buildProfile(LINES, PROPOSALS, { ...initialConfirm(PROPOSALS), keptIds: ["sql", "new:wound-care", "new:patient-intake"] }, skills);

//   a1 SQL -> Strong. a2 SQL, Wound care -> Strong. a3 Patient intake, Excel -> Excel alone unlocks it. a4 Wound care, Patient intake (nice Kombucha) -> Strong.
//   Excel: a must-have in 1 of the 4 ads. Nothing blocked. Nothing in progress.
const ad = (id: string, title: string, requirements: Parameters<typeof job>[0]) => ({ id, job: { ...job(requirements), id, title } });
const ADS = [ad("a1", "Desk Clerk", [SQL]), ad("a2", "Ward Assistant", [SQL, WOUND]), ad("a3", "Intake Clerk", [INTAKE, EXCEL]), ad("a4", "Night Helper", [WOUND, INTAKE, KOMBUCHA])];

const orders = <T,>(items: T[]): T[][] => (items.length <= 1 ? [items] : items.flatMap((x, i) => orders(items.filter((_, j) => j !== i)).map((rest) => [x, ...rest])));

describe("CR-9 A: the roadmap report with kept skills that match only later ads", () => {
  it("KR1: the whole report, line by line", () => {
    expect(roadmapReport(built(), ADS, skills, 4)?.lines.map((l) => l.text)).toEqual([
      "Based on 4 saved ads we could judge and the profile in use. Every number was counted by the app from them; none is a prediction.",
      "Already Strong: 3 jobs (Desk Clerk, Brindle Clinic; Ward Assistant, Brindle Clinic; Night Helper, Brindle Clinic)",
      "Skills to build, in order:",
      "1. Excel: unlocks 1 job (Intake Clerk, Brindle Clinic). Total so far: 1 job.",
      "Asked as a must-have in 1 of your 4 saved ads.",
      "A skill can be asked in more ads than it unlocks: an ad may need more than one skill, may already be unlocked by a skill higher up this list, or may be held back by something other than skills.",
      "Blocked jobs: none",
      "Timeline from skills in progress: none.",
    ]);
  });

  it("KR2: in all 24 orders of the ads: no internal id, one ranked skill (Excel), three Strong ads", () => {
    for (const order of orders(ADS)) {
      const at = order.map((a) => a.id).join(" ");
      const text = roadmapReport(built(), order, skills, 4)!.lines.map((l) => l.text);
      expect(text.filter((line) => /\b(kept|new|ev|sent):/.test(line)), at).toEqual([]);
      expect(text.filter((line) => /^\d+\. /.test(line)).map((line) => line.slice(0, 9)), at).toEqual(["1. Excel:"]);
      expect(text.filter((line) => line.startsWith("Already Strong: 3 jobs")), at).toHaveLength(1);
    }
  });
});
