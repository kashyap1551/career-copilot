import { describe, expect, it } from "vitest";
import { currentStep, showsTopBar } from "@/app/shell";
import { STEP_AD, STEP_CV, STEP_PROFILE, STEP_REPORT, THEME_DARK, THEME_LIGHT, THEME_SYSTEM, TOP_DEMO } from "@/lib/shell/wording";

// ST-8: which of the four steps is highlighted, where the top bar is drawn, and the new words (approved 2026-12-04). Written BEFORE the code.
//
// HAND-WORKED: a report wins. Otherwise a started ad, or a saved profile in use, means "Job ad". Otherwise a read CV means "Your profile".
// Otherwise "Your CV".
//   cvRead usingSaved adStarted hasReport  step
//     no       no        no        no      cv
//    yes       no        no        no      profile
//    yes       no       yes        no      ad
//     no       no       yes        no      ad
//     no      yes        no        no      ad
//    yes       no       yes       yes      report
//     no       no       yes       yes      report   (a report from a typed list)
// The top bar is not drawn on the demo (it has its own banner, and nothing done in the demo may be saved): "/demo" and under it.

describe("ST-8: the page shell", () => {
  it("SH1: the current step", () => {
    const rows: [boolean, boolean, boolean, boolean, string][] = [
      [false, false, false, false, "cv"],
      [true, false, false, false, "profile"],
      [true, false, true, false, "ad"],
      [false, false, true, false, "ad"],
      [false, true, false, false, "ad"],
      [true, false, true, true, "report"],
      [false, false, true, true, "report"],
    ];
    for (const [cvRead, usingSaved, adStarted, hasReport, step] of rows) {
      expect(currentStep({ cvRead, usingSaved, adStarted, hasReport }), JSON.stringify([cvRead, usingSaved, adStarted, hasReport])).toBe(step);
    }
  });
  it("SH2: where the top bar is drawn", () => {
    expect(["/", "/privacy", "/demo", "/demo/anything", "/demonstration"].map(showsTopBar)).toEqual([true, true, false, false, true]);
  });
  it("SH3: the new words are exactly these", () => {
    expect([TOP_DEMO, STEP_CV, STEP_PROFILE, STEP_AD, STEP_REPORT, THEME_LIGHT, THEME_DARK, THEME_SYSTEM]).toEqual([
      "Try the demo", "Your CV", "Your profile", "Job ad", "Report", "Light", "Dark", "System",
    ]);
  });
});
