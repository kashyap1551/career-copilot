// AU-2: runs before every test file (vitest.config.mts). The tests start from the same environment wherever they run: a switch set in the shell or
// by the CI workflow must not change what they see. A test that wants the switch sets it itself (vi.stubEnv).
delete process.env.AI_ENABLED;
