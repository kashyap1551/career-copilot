import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// AU-3: the rules written down once (CLAUDE.md) and the shared permission rules (.claude/settings.json). Written before either was changed.
//
// The command checks use a small model of how Claude Code's documentation says Bash rules match (code.claude.com/docs/en/permissions, read
// 2026-12-03): `*` matches any text, a trailing " *" (or ":*") also matches the bare command, a rule with no `*` is one exact command, and a deny
// rule matches past leading VAR=value words. It is a model of the documented rules, NOT Claude Code itself.

const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");
const settings = JSON.parse(read(".claude/settings.json")) as { permissions: { allow?: string[]; ask?: string[]; deny?: string[] } };
const deny = settings.permissions.deny ?? [];
const ask = settings.permissions.ask ?? [];

const escape = (s: string) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
function matches(rule: string, command: string): boolean {
  const m = /^Bash\((.*)\)$/.exec(rule);
  if (!m) return false;
  const p = m[1].replace(/:\*$/, " *");
  if (p.endsWith(" *") && command === p.slice(0, -2)) return true;
  return new RegExp(`^${p.split("*").map(escape).join(".*")}$`).test(command);
}
const unassigned = (c: string) => c.replace(/^(?:[A-Za-z_][A-Za-z0-9_]*=\S*\s+)+/, "");
const denied = (command: string) => deny.some((r) => matches(r, command) || matches(r, unassigned(command)));

describe("AU-3 settings: what is denied", () => {
  it("CS1: it only tightens: deny and ask, no allow; the two old .env rules stay; no personal path", () => {
    expect(settings.permissions.allow).toBeUndefined();
    expect(deny).toEqual(expect.arrayContaining(["Read(./.env)", "Read(./.env.*)", "Read(.env*)"]));
    expect(read(".claude/settings.json")).not.toContain("/Users/");
  });

  it("CS2: force-push, hard reset, stash, checkout of everything, branch deletion", () => {
    for (const c of [
      "git push --force", "git push -f", "git push origin step-x --force", "git push -q origin step-x -f", "git push --force-with-lease", "git push origin +step-x",
      "git push origin --delete step-x", "git reset --hard", "git reset --hard HEAD~1", "git stash", "git stash push -m x", "git stash pop", "git stash drop", "git stash -u",
      "git checkout -- .", "git checkout HEAD -- .", "git checkout .", "git branch -d step-x", "git branch -D step-x", "git branch --delete step-x", "git clean -fdx",
    ]) expect(denied(c), c).toBe(true);
  });

  it("CS3: the everyday commands stay possible", () => {
    for (const c of [
      "git push -q origin step-automation", "git push -u origin step-automation", "git push --follow-tags", "git stash list", "git checkout -- lib/cv/profile.ts",
      "git restore --source=ee39264 -- lib/cv/parts.ts", "git branch --show-current", "git branch -a", "git reset -q", "git status --short",
      "npm run every-cv:baseline -- --dry", "npm run every-cv:baseline -- --fingerprint", "npm run eval-check -- --dry", "npm run eval-check -- --fingerprint", "npm run verify",
    ]) expect(denied(c), c).toBe(false);
  });

  it("CS4: a command that sets EVERY_CV_GO is denied, and so is a real run even if the setting is stripped before matching", () => {
    for (const c of ["EVERY_CV_GO=yes npm run every-cv:baseline", "export EVERY_CV_GO=yes", "env EVERY_CV_GO=yes npm run eval-check"]) expect(denied(c), c).toBe(true);
    for (const c of ["npm run every-cv:baseline", "npm run -s every-cv:baseline", "npm run every-cv:baseline -- --pairs=pair-01", "npm run eval-check", "npm run eval-check -- --calibration --confirm=all"]) expect(denied(c), c).toBe(true);
  });

  it("CS5: eval-runs may not be edited or deleted", () => {
    expect(deny).toEqual(expect.arrayContaining(["Edit(eval-runs/**)", "Edit(~/Desktop/career-copilot/eval-runs/**)"]));
    for (const c of ["rm -rf eval-runs", "rm eval-runs/every-cv/x.json", "mv eval-runs old", "rmdir eval-runs/x", "find eval-runs -name x -delete"]) expect(denied(c), c).toBe(true);
    expect(denied("ls eval-runs")).toBe(false);
  });

  it("CS6: the wording the owner approves is asked for before an edit", () => {
    expect(ask).toEqual(["Edit(/lib/privacy/**)", "Edit(/lib/cv/checkWording.ts)", "Edit(/app/privacy/**)"]);
  });
});

describe("AU-3 CLAUDE.md", () => {
  const text = read("CLAUDE.md");
  const lines = text.replace(/\n$/, "").split("\n");

  it("CM1: at most 80 lines; the import stays first; the older sections stay", () => {
    expect(lines.length).toBeLessThanOrEqual(80);
    expect(lines[0]).toBe("@AGENTS.md");
    for (const h of ["# Career Co-pilot", "## Rules that never bend", "## Git, cost, reports", "## Stack", "## Folders and commands", "## How to work with me"]) expect(lines, h).toContain(h);
  });

  it("CM2: it starts with four lines on the project and the owner", () => {
    const at = lines.indexOf("## Read first: the project and the owner");
    expect(at).toBe(2);
    const four = lines.slice(at + 1, lines.indexOf("", at + 1));
    expect(four).toHaveLength(4);
    expect(four.join(" ")).toContain("product management student, not a coder");
  });

  it("CM3: the ten rules are there", () => {
    for (const start of [
      "- Never read .env.local or any .env file.", "- No real AI call, ever, by you.", "- eval-runs/ exists only on the owner's Mac", "- Git: no force-push",
      "- Pinned values do not move", "- Wording: do not edit lib/cv/checkWording.ts", "- Tests first. Never change an expectation", "- Break checks: save a copy",
      "- Manual checks never open session storage.", "- Reports: plain words, 15 to 30 lines.",
    ]) expect(lines.filter((l) => l.startsWith(start)), start).toHaveLength(1);
  });
});
