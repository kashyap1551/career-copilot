import { formatPackInput, INSTRUCTIONS_PACK } from "../lib/ai/writePack";
import { evalFingerprint, fingerprintLine, requestHash } from "../lib/engine/evalFingerprint";
import { vocabHash } from "../lib/engine/vocabHash";
import { evalPackMain } from "./evalPackMain";
import { estimate, io, loadEnv, requestBody, save, write } from "./packWiring";

// The command-line entry of `npm run eval:pack` (CR-32). The logic is in scripts/evalPackMain.ts, tested with a stand-in writer.

evalPackMain({
  ...io,
  args: process.argv.slice(2),
  env: process.env,
  loadEnv,
  write,
  estimate,
  save,
  fingerprint: async (items) => {
    const vocabulary = vocabHash();
    const request = await requestBody();
    const full = evalFingerprint({ request, ads: items.map((i) => ({ id: i.case.id, text: formatPackInput(i.request), key: i.case.requirements })), vocabulary });
    return { hash10: requestHash(request).slice(0, 10), instructionsLength: INSTRUCTIONS_PACK.length, line: fingerprintLine(request, INSTRUCTIONS_PACK.length, full, vocabulary) };
  },
}).then(
  (code) => {
    process.exitCode = code;
  },
  () => {
    console.error("The interview pack eval stopped on an unexpected error.");
    process.exitCode = 1;
  },
);
