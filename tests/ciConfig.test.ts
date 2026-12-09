import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// AU-2: what the workflow must say, checked by reading it as text (no YAML library). Written before .github/workflows/ci.yml existed.
// The Node major is the one this project uses locally (24).

const path = join(process.cwd(), ".github/workflows/ci.yml");
const text = existsSync(path) ? readFileSync(path, "utf8") : "";
const lines = text.split("\n").filter((l) => !l.trim().startsWith("#"));

// The lines under `key:` at the given indent, up to the next line indented that little or less.
function block(key: string, indent = 0, within: string[] = lines): string[] {
  const start = within.findIndex((l) => l === `${" ".repeat(indent)}${key}:`);
  if (start === -1) return [];
  const rest = within.slice(start + 1);
  const end = rest.findIndex((l) => l.trim() !== "" && l.length - l.trimStart().length <= indent);
  return (end === -1 ? rest : rest.slice(0, end)).filter((l) => l.trim() !== "");
}
const trimmed = (b: string[]) => b.map((l) => l.trim());
const verify = () => trimmed(block("verify", 2));

describe("AU-2: the CI workflow", () => {
  it("CI1: it runs on every push and every pull request, with no filter", () => {
    expect(trimmed(block("on"))).toEqual(["push:", "pull_request:"]);
  });

  it("CI2: it may only read the repository", () => {
    expect(trimmed(block("permissions"))).toEqual(["contents: read"]);
    expect(lines.filter((l) => l.trim() === "permissions:" || l.trim().startsWith("permissions:"))).toHaveLength(1);
    expect(text).not.toMatch(/:\s*write\b/);
  });

  it("CI3: the verify job runs on ubuntu-latest and stops after 15 minutes", () => {
    expect(verify()).toContain("runs-on: ubuntu-latest");
    expect(verify()).toContain("timeout-minutes: 15");
  });

  it("CI4: a newer run of the same branch cancels the older one", () => {
    expect(trimmed(block("concurrency"))).toEqual(["group: ${{ github.workflow }}-${{ github.ref }}", "cancel-in-progress: true"]);
  });

  it("CI5: checkout, Node 24 with the npm cache, npm ci, npm run verify, in this order", () => {
    const job = verify();
    const at = ["- uses: actions/checkout@v7", "- uses: actions/setup-node@v7", "node-version: 24", "cache: npm", "- run: npm ci", "- run: npm run verify"].map((s) => job.indexOf(s));
    expect(at.every((i) => i >= 0), JSON.stringify(job)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("CI6: the AI is switched off, and there is no secret, no key and no access code anywhere in the file", () => {
    expect(trimmed(block("env"))).toEqual(['AI_ENABLED: "false"']);
    expect(text.length).toBeGreaterThan(0);
    for (const forbidden of [/secrets\s*\./i, /secrets\s*:/i, /groq/i, /gsk_/, /access.?code/i, /EVERY_CV_GO/]) expect(text, String(forbidden)).not.toMatch(forbidden);
  });
});

// AU-4: the second job runs the browser tests after verify passed, and keeps the screenshots and the report for 7 days.
describe("AU-4: the browser job", () => {
  const e2e = () => trimmed(block("e2e", 2));

  it("CI7: it needs verify, runs on ubuntu-latest with a time limit, and installs chromium with its system packages", () => {
    const job = e2e();
    expect(job).toContain("needs: verify");
    expect(job).toContain("runs-on: ubuntu-latest");
    expect(job).toContain("timeout-minutes: 15");
    const at = ["- uses: actions/checkout@v7", "- uses: actions/setup-node@v7", "node-version: 24", "cache: npm", "- run: npm ci", "- run: npx playwright install --with-deps chromium", "- run: npm run e2e:main"].map((x) => job.indexOf(x));
    expect(at.every((i) => i >= 0), JSON.stringify(job)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
  });

  it("CI8: the screenshots and the report are kept for 7 days, also when a test failed", () => {
    const job = e2e();
    const upload = job.indexOf("- uses: actions/upload-artifact@v7");
    expect(upload).toBeGreaterThan(job.indexOf("- run: npm run e2e:main"));
    const after = job.slice(upload);
    for (const x of ["if: always()", "e2e/screenshots", "playwright-report", "retention-days: 7"]) expect(after, x).toContain(x);
  });
});
