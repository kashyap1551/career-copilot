import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// CR-32: the switches of the interview pack's two real runs are denied to Claude Code in the shared settings, the same way as the others
// (tests/claudeGuardsDemo.test.ts). The matching is that file's small model of the documented Bash rules (`*` matches any text), NOT Claude Code itself.

const deny = (JSON.parse(readFileSync(join(process.cwd(), ".claude/settings.json"), "utf8")) as { permissions: { deny?: string[] } }).permissions.deny ?? [];
const escape = (s: string) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
const denied = (command: string) =>
  deny.some((r) => {
    const m = /^Bash\((.*)\)$/.exec(r);
    return m !== null && new RegExp(`^${m[1].split("*").map(escape).join(".*")}$`).test(command);
  });

describe("CR-32 settings: the pack's real runs", () => {
  it("CP1: both switches have their rule", () => {
    expect(deny).toEqual(expect.arrayContaining(["Bash(*DEMO_PACK_GO=*)", "Bash(*PACK_EVAL_GO=*)"]));
  });

  it("CP2: a command that sets either switch is denied; the dry runs are not", () => {
    for (const c of [
      "AI_ENABLED=true DEMO_PACK_GO=yes npm run demo:pack",
      "AI_ENABLED=true PACK_EVAL_GO=yes EXPECT_REQUEST_HASH=0123456789 EXPECT_INSTRUCTIONS_LEN=100 npm run eval:pack",
      "export PACK_EVAL_GO=yes",
      "env DEMO_PACK_GO=yes npm run -s demo:pack",
    ]) expect(denied(c), c).toBe(true);
    for (const c of ["npm run eval:pack -- --dry", "npm run eval:pack -- --fingerprint", "npm run demo:pack -- --dry"]) expect(denied(c), c).toBe(false);
  });
});
