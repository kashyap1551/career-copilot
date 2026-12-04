import { describe, expect, it } from "vitest";

// AU-2: the tests must not depend on the shell they run in. The CI workflow sets AI_ENABLED=false (so that nothing there can call the AI), and the
// route tests expect the switch to be unset: with it inherited, 31 of them failed (found 2026-12-03). tests/setup/cleanEnv.ts clears it before every
// test file; a test that wants the switch sets it itself. This test is red only when it runs with the switch set and the clearing gone.

describe("AU-2: a clean environment for the tests", () => {
  it("TE1: the AI switch of the shell does not reach the tests", () => {
    expect(process.env.AI_ENABLED).toBeUndefined();
  });
});
