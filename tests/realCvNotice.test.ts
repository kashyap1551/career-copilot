import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// CR-26 (owner's decision, 2026-12-05): real CVs are let in, so the "use a made-up CV for now" notice is gone from the page, from README.md
// and from the case study. The two new sentences are the owner's words.

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const sources = (dir: string) =>
  readdirSync(join(process.cwd(), dir), { recursive: true, encoding: "utf8" })
    .filter((f) => /\.(ts|tsx)$/.test(f))
    .map((f) => join(dir, f));
const NOTICE = /Testing only|made-up CV for now|not a real one/;

describe("CR-26: the made-up CV notice is gone", () => {
  it("RN1: no file under app/ or lib/ says it", () => {
    const files = [...sources("app"), ...sources("lib")];
    expect(files).toContain("app/CvBox.tsx");
    expect(files.filter((f) => NOTICE.test(read(f)))).toEqual([]);
  });

  it("RN2: README.md's Live line names only the access code", () => {
    expect(read("README.md").split("\n")).toContain("- **Live:** https://career-copilot-theta-seven.vercel.app (reading your own text needs an access code)");
    expect(read("README.md")).not.toMatch(NOTICE);
  });

  it("RN3: the case study's line about real CVs is the owner's sentence", () => {
    const study = read("docs/CASE-STUDY.md").replaceAll("**", "");
    expect(study).toContain("Before the owner sends a real CV: a new access code, which he sets himself.");
    expect(study).not.toContain("Before real CVs");
    expect(study).not.toContain("still says to use a made-up CV");
  });
});
