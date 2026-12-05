// The first 10 characters of the hash of the request the interview pack sends to the AI (the instructions, the answer schema, the settings, the model),
// as the other pins. A test (tests/packRequestHashPin.test.ts) computes it call-free from the real request and fails if it differs: when the prompt, the
// answer schema or a setting changes on purpose, change this AND the literal of that test in the same commit, and say so in docs/DECISIONS.md.
export const PACK_REQUEST_HASH = "0dfe9f9f7a";
