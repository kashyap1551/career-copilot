import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// CR-114: the owner confirmed the state of the live site: ATS_ENABLED, INTERVIEW_ENABLED and GAPS_ENABLED are all true since 15 Dec 2026; advice for the gaps, interview prep and the CV file check are
// live; the Market view (MARKET_ENABLED) is off. Written BEFORE the documents changed. The old dated records (round reports, older DECISIONS and HANDOFF lines) say what was true on their day and are not read here.
const read = (f: string) => readFileSync(f, "utf8");
const readme = read("README.md");

describe("CR-114: the documents say what is live", () => {
  it("S1: the README names the three live features, each as live, and the Market view as off", () => {
    expect(readme).toMatch(/\*\*Advice for the gaps\*\* \(live\)/);
    expect(readme).toMatch(/\*\*Interview prep\*\* \(live\)/);
    expect(readme).toMatch(/\*\*CV file check\*\* \(live\)/);
    expect(readme).toMatch(/Market view[^\n]*switched off[^\n]*not being shipped/);
    expect(readme).not.toMatch(/All four are built and \*\*switched off\*\*/);
    for (const line of readme.split("\n")) if (/switched off/i.test(line)) expect(line, line).not.toMatch(/advice|interview prep|CV file check/i);
  });
  it("S2: SWITCH-ON.md says the three switches are true since 15 Dec, confirmed by the owner, and no longer says every switch is off or that the README must be brought up to date", () => {
    const t = read("docs/SWITCH-ON.md");
    expect(t).toMatch(/ATS_ENABLED[^\n]*INTERVIEW_ENABLED[^\n]*GAPS_ENABLED[^\n]*(are all|all) `?true`?[^\n]*since 15 Dec/);
    expect(t).toMatch(/confirmed by the owner[^\n]*16 Dec 2026/i);
    expect(t).toMatch(/Market view[^\n]*off/);
    expect(t).not.toMatch(/Every switch is off, and nothing below has been done/);
    expect(t).not.toMatch(/The README says all of these are switched off/);
    expect(t).toContain("ATS_ENABLED=true INTERVIEW_ENABLED=true GAPS_ENABLED=true npm run smoke:live");
  });
  it("S3: the word lists of the three features no longer say that nothing of them is on the live site", () => {
    expect(read("docs/ats/WORDS-TO-APPROVE.md").split("\n")[2]).not.toMatch(/Nothing here is on the live site yet|which is off until the reviewer sets it/);
    expect(read("docs/interview/WORDS-TO-APPROVE.md")).not.toMatch(/Nothing here is on the live site: interview prep is behind/);
    expect(read("docs/SWITCH-ON-WORDS.md")).not.toMatch(/Nothing is live yet|all three switches are off/);
    expect(read("docs/SWITCH-ON-WORDS.md").split("\n")[4]).toMatch(/true since 15 Dec/);
    // the Market view's list still says that it is off
    expect(read("docs/market/WORDS-TO-APPROVE.md")).toMatch(/Market view is behind `MARKET_ENABLED`, which is off/);
  });
  it("S4: HANDOFF's top says what is live and that the Market view is off, and has no 'switches off' line for the current branch", () => {
    const top = read("docs/HANDOFF.md").split("\n").slice(0, 8).join("\n");
    expect(top).toMatch(/CR-114/);
    expect(top).toMatch(/ATS_ENABLED`?, `?INTERVIEW_ENABLED`? and `?GAPS_ENABLED`?[^\n]*true[^\n]*since 15 Dec/);
    expect(top).not.toMatch(/nothing merged; switches off/);
  });
  it("S5: DECISIONS records it", () => {
    const line = read("docs/DECISIONS.md").split("\n").filter((l) => l.startsWith("- 2026-12-16, CR-114")).join("\n");
    expect(line).toMatch(/ATS_ENABLED, INTERVIEW_ENABLED and GAPS_ENABLED[^\n]*true since 15 Dec/);
    expect(line).toMatch(/Market view[^\n]*off/);
    expect(line).toMatch(/owner/);
  });
});
