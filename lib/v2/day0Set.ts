import { DEMO_CV_LINES } from "../demo/data";

// CR-44 parts B and D: the Day 0 set. The ads and the owner's CV are files on the owner's computer (git ignores them: fixtures/real-ads/*,
// fixtures/private-cvs/); the invented developer CV is committed (fixtures/known-cases/sam-example-cv.txt); the analyst CV is the demo's. docs/v2/DAY0-PLAN.md
// lists the same set and pairs.

export type SetAd = { id: string; file: string };
export type SetCv = { id: "owner" | "analyst" | "dev"; file: string | null; text?: string };
export type SetPair = { id: string; cv: SetCv["id"]; ad: string };

const ad = (id: string): SetAd => ({ id, file: `fixtures/real-ads/${id}.txt` });
export const ADS: SetAd[] = ["ad-01", "ad-05", "ad-08", "v2-01", "v2-02", "v2-03", "v2-04", "v2-05", "v2-06", "v2-07", "v2-08", "v2-09"].map(ad);

export const CVS: SetCv[] = [
  { id: "owner", file: "fixtures/private-cvs/owner-test.txt" },
  { id: "analyst", file: null, text: DEMO_CV_LINES.join("\n") },
  { id: "dev", file: "fixtures/known-cases/sam-example-cv.txt" },
];

export const PAIRS: SetPair[] = [
  { id: "P01", cv: "owner", ad: "ad-01" },
  { id: "P02", cv: "owner", ad: "ad-05" },
  { id: "P03", cv: "owner", ad: "v2-01" },
  { id: "P04", cv: "owner", ad: "v2-02" },
  { id: "P05", cv: "owner", ad: "v2-03" },
  { id: "P06", cv: "owner", ad: "v2-04" },
  { id: "P07", cv: "owner", ad: "v2-07" },
  { id: "P08", cv: "owner", ad: "v2-09" },
  { id: "P09", cv: "analyst", ad: "v2-05" },
  { id: "P10", cv: "analyst", ad: "v2-01" },
  { id: "P11", cv: "dev", ad: "v2-06" },
  { id: "P12", cv: "dev", ad: "v2-08" },
];
