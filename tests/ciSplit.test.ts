import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// CR-76: the browser tests are three jobs on GitHub that run side by side (they took one job past its 15 minutes in CR-74). Written before the workflow and the scripts changed. By hand, the three:
//   e2e   = `npm run e2e:main`: the main run (the pages, flows, shell, roadmap ...)
//   live  = `npm run e2e:live`: the demo-bullets run, then e2e/v2live.e2e.ts only, with the switch on
//   sweep = `npm run e2e:sweep`: e2e/sweep.e2e.ts only (the dead-click sweep, the biggest file), with the switch on
// `npm run e2e` stays the whole run on one computer, so the gate everyone runs is the same as before. Never skip a test: the three together must run every file the whole run runs.

const text = readFileSync(".github/workflows/ci.yml", "utf8");
const lines = text.split("\n").filter((l) => !l.trim().startsWith("#"));
const job = (name: string) => {
  const start = lines.findIndex((l) => l === `  ${name}:`);
  if (start === -1) return [];
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => l.trim() !== "" && l.length - l.trimStart().length <= 2);
  return (end === -1 ? rest : rest.slice(0, end)).map((l) => l.trim()).filter(Boolean);
};
const scripts = JSON.parse(readFileSync("package.json", "utf8")).scripts as Record<string, string>;
const v2liveConfig = readFileSync("playwright.v2live.config.ts", "utf8");

describe("CR-76: the browser tests in parallel jobs", () => {
  it("CS1: the jobs are verify, e2e, live, sweep and engines", () => {
    expect([...text.matchAll(/^ {2}([a-z0-9-]+):\s*$/gm)].map((m) => m[1]).filter((n) => ["verify", "e2e", "live", "sweep", "engines"].includes(n))).toEqual(["verify", "e2e", "live", "sweep", "engines"]);
  });
  it("CS2: each browser job needs verify only (so they start together), runs on ubuntu-latest and has a time limit of at most 30 minutes", () => {
    for (const name of ["e2e", "live", "sweep"]) {
      const j = job(name);
      expect(j, name).toContain("needs: verify");
      expect(j, name).toContain("runs-on: ubuntu-latest");
      const limit = Number(j.find((l) => l.startsWith("timeout-minutes:"))?.split(":")[1]);
      expect(limit, name).toBeGreaterThan(0);
      expect(limit, name).toBeLessThanOrEqual(30);
    }
  });
  it("CS3: each runs its own script, after installing chromium, and keeps its own report for 7 days, also when it failed", () => {
    const own = { e2e: "npm run e2e:main", live: "npm run e2e:live", sweep: "npm run e2e:sweep" };
    for (const [name, script] of Object.entries(own)) {
      const j = job(name);
      expect(j.filter((l) => l.startsWith("- run: npm run e2e")), name).toEqual([`- run: ${script}`]);
      expect(j.indexOf("- run: npx playwright install --with-deps chromium"), name).toBeGreaterThan(-1);
      expect(j.indexOf(`- run: ${script}`), name).toBeGreaterThan(j.indexOf("- run: npx playwright install --with-deps chromium"));
      const upload = j.indexOf("- uses: actions/upload-artifact@v7");
      expect(upload, name).toBeGreaterThan(j.indexOf(`- run: ${script}`));
      expect(j.slice(upload), name).toEqual(expect.arrayContaining(["if: always()", `name: ${name}`, "retention-days: 7"]));
    }
  });
  it("CS4: the three together run every file of the whole run, once: no test is left out", () => {
    const whole = scripts["e2e"];
    expect(whole).toBe("playwright test -c playwright.demo-bullets.config.ts && playwright test && playwright test -c playwright.v2live.config.ts");
    expect(scripts["e2e:main"]).toBe("playwright test");
    // the whole run's third part is the v2live config; the two scripts are that config with one file each, and the config names exactly those two
    expect(v2liveConfig).toContain('testMatch: ["v2live.e2e.ts", "sweep.e2e.ts"]');
    expect(scripts["e2e:live"]).toBe("playwright test -c playwright.demo-bullets.config.ts && playwright test -c playwright.v2live.config.ts v2live.e2e.ts");
    expect(scripts["e2e:sweep"]).toBe("playwright test -c playwright.v2live.config.ts sweep.e2e.ts");
    // the parts, in the order of the whole run: bullets (in live), main, v2live (in live), sweep (the other file of the v2live config)
    const [bullets, main, v2live] = whole.split(" && ");
    expect([bullets, main, v2live]).toEqual(["playwright test -c playwright.demo-bullets.config.ts", scripts["e2e:main"], "playwright test -c playwright.v2live.config.ts"]);
    expect(scripts["e2e:live"].split(" && ")[0]).toBe(bullets);
  });
  it("CS5: the two filters are distinct file names, so neither runs the other's file", () => {
    expect("sweep.e2e.ts").not.toContain("v2live.e2e.ts");
    expect("v2live.e2e.ts").not.toContain("sweep.e2e.ts");
  });
});
