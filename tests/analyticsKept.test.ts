import { describe, expect, it } from "vitest";
import { screenOutcomes } from "@/app/screenOutcomes";
import { skills } from "@/fixtures/skills";
import { buildProfile, initialConfirm } from "@/lib/cv/profile";
import type { CvSkill } from "@/lib/engine/fromCv";
import { EXCEL, INTAKE, job, KOMBUCHA, LINES, P, SQL, WOUND } from "./support/evidenceFixtures";

// CR-9 A: the analytics brought in from step-8.2 list EVERY asked skill, the met ones too, so they meet the same-name matches the every-CV work added
// after that branch split off. A kept skill must be counted across all the ads and shown by the name the person kept, never by its engine id.
// The same invented person and four ads as tests/roadmapKept.test.ts; the expected lines were worked out by hand before the test was run.
const PROPOSALS: CvSkill[] = [
  ...P,
  { name: "Wound care", skillId: "new:wound-care", listed: false, line: 3, quote: "Dressed and monitored wounds", label: "named" },
  { name: "Patient intake", skillId: "new:patient-intake", listed: false, line: 4, quote: "Gave intake interviews", label: "named" },
];
const built = () => buildProfile(LINES, PROPOSALS, { ...initialConfirm(PROPOSALS), keptIds: ["sql", "new:wound-care", "new:patient-intake"] }, skills);

//   a1 SQL -> Strong. a2 SQL, Wound care -> Strong. a3 Patient intake, Excel -> one must missing: Good.
//   a4 Wound care, Patient intake (nice Kombucha, not kept: not judged) -> Strong.
//   Asked (must-haves): Patient intake 2 (a3, a4), SQL 2 (a1, a2), Wound care 2 (a2, a4), Excel 1 (a3). Ties by name.
const ad = (id: string, title: string, requirements: Parameters<typeof job>[0]) => ({ id, job: { ...job(requirements), id, title } });
const ADS = [ad("a1", "Desk Clerk", [SQL]), ad("a2", "Ward Assistant", [SQL, WOUND]), ad("a3", "Intake Clerk", [INTAKE, EXCEL]), ad("a4", "Night Helper", [WOUND, INTAKE, KOMBUCHA])];

const LINES_EXPECTED = [
  "Based on 4 saved ads we could judge and the profile in use. Every number was counted by the app from them; none is a prediction.",
  "Fit levels across your saved ads",
  "(These are the levels shown on your saved ads, counted against the profile in use.)",
  "Strong: 3 of your 4 saved ads",
  "Good: 1 of your 4 saved ads",
  "Stretch: 0 of your 4 saved ads",
  "Long shot: 0 of your 4 saved ads",
  "Skills asked across your 4 saved ads",
  "Patient intake (on your profile): must-have in 2 ads",
  "SQL (on your profile): must-have in 2 ads",
  "Wound care (on your profile): must-have in 2 ads",
  "Excel (not on your profile): must-have in 1 ad",
  "Skills of yours that are asked for in your 4 saved ads",
  "Patient intake (on your profile): must-have in 2 ads",
  "SQL (on your profile): must-have in 2 ads",
  "Wound care (on your profile): must-have in 2 ads",
];

const analyticsLines = (ads: typeof ADS) => {
  const outcome = screenOutcomes(built(), ads, skills, 4).analytics;
  if (outcome.kind !== "ready") throw new Error(`analytics ${outcome.kind}`);
  return outcome.analytics.lines.map((l) => l.text);
};

const orders = <T,>(items: T[]): T[][] => (items.length <= 1 ? [items] : items.flatMap((x, i) => orders(items.filter((_, j) => j !== i)).map((rest) => [x, ...rest])));

describe("CR-9 A: the analytics with kept skills that match only later ads", () => {
  it("KA1: the whole block, line by line", () => {
    expect(analyticsLines(ADS)).toEqual(LINES_EXPECTED);
  });

  it("KA2: the same lines in all 24 orders of the ads, with no internal id", () => {
    for (const order of orders(ADS)) {
      const at = order.map((a) => a.id).join(" ");
      const lines = analyticsLines(order);
      expect(lines.filter((l) => /\b(kept|new|ev|sent):/.test(l)), at).toEqual([]);
      expect(lines, at).toEqual(LINES_EXPECTED);
    }
  });
});
