import fs from "node:fs";
import path from "node:path";
import { requestHash } from "../lib/engine/evalFingerprint";
import { demoPackMain } from "./demoPackMain";
import { estimate, io, loadEnv, requestBody, save, write } from "./packWiring";

// The command-line entry of `npm run demo:pack` (CR-32). The logic is in scripts/demoPackMain.ts, tested with a stand-in writer. Without the two switches
// (see the logic file) or with `-- --dry` it only prints what a run would do: no AI call, no settings file read.

const prepared = path.join(process.cwd(), "lib", "demo", "preparedPacks.json");

demoPackMain({
  ...io,
  args: process.argv.slice(2),
  env: process.env,
  loadEnv,
  write,
  estimate,
  save,
  requestHash: async () => requestHash(await requestBody()).slice(0, 10),
  readFile: () => (fs.existsSync(prepared) ? fs.readFileSync(prepared, "utf8") : null),
  // Written beside the file and moved over it, so a stopped run never leaves half a file.
  writeFile: (text) => {
    fs.writeFileSync(`${prepared}.new`, text);
    fs.renameSync(`${prepared}.new`, prepared);
  },
}).then(
  (code) => {
    process.exitCode = code;
  },
  () => {
    console.error("The demo pack run stopped on an unexpected error.");
    process.exitCode = 1;
  },
);
