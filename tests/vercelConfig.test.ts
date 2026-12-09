import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// CR-78: only `main` deploys on Vercel. The owner's plan allows 100 deployments a day for all his projects together, and every branch push made a preview deployment, so the limit ran out and merged work stopped
// reaching the live site. vercel.json says: every branch does not deploy (`**` is false), `main` does. Vercel matches branch names with minimatch; a branch that matches more than one rule deploys when one of them
// is true, so `main` deploys and nothing else. By hand: the file holds exactly those two keys under git.deploymentEnabled, and nothing about builds, rewrites or headers.
const config = JSON.parse(readFileSync("vercel.json", "utf8"));

describe("CR-78: vercel.json", () => {
  it("VC1: no branch deploys, except main", () => {
    expect(config.git.deploymentEnabled["**"]).toBe(false);
    expect(config.git.deploymentEnabled.main).toBe(true);
  });
  it("VC2: that is all it says about branches, and it sets nothing else (the dashboard keeps build, rewrite and header settings)", () => {
    expect(config.git.deploymentEnabled).toEqual({ "**": false, main: true });
    expect(Object.keys(config).sort()).toEqual(["$schema", "git"]);
    expect(Object.keys(config.git)).toEqual(["deploymentEnabled"]);
  });
});
