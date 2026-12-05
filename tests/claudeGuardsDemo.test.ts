import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// CR-23: the switch of the demo's real run is denied to Claude Code in the shared settings, the same way as the every-CV run's switch (AU-3,
// tests/claudeGuards.test.ts). The matching is that file's small model of the documented Bash rules (`*` matches any text), NOT Claude Code itself.

const deny = (JSON.parse(readFileSync(join(process.cwd(), ".claude/settings.json"), "utf8")) as { permissions: { deny?: string[] } }).permissions.deny ?? [];
const escape = (s: string) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
const denied = (command: string) =>
  deny.some((r) => {
    const m = /^Bash\((.*)\)$/.exec(r);
    return m !== null && new RegExp(`^${m[1].split("*").map(escape).join(".*")}$`).test(command);
  });

describe("CR-23 settings: the demo's real run", () => {
  it("CD1: the rule stands next to the other real-run switch", () => {
    expect(deny).toEqual(expect.arrayContaining(["Bash(*EVERY_CV_GO=*)", "Bash(*DEMO_BULLETS_GO=*)"]));
  });

  it("CD2: a command that sets the switch is denied; the dry run is not", () => {
    for (const c of ["AI_ENABLED=true DEMO_BULLETS_GO=yes npm run demo:bullets", "DEMO_BULLETS_GO=yes npm run demo:bullets", "export DEMO_BULLETS_GO=yes", "env DEMO_BULLETS_GO=yes npm run -s demo:bullets"]) {
      expect(denied(c), c).toBe(true);
    }
    expect(denied("npm run demo:bullets")).toBe(false);
  });
});
