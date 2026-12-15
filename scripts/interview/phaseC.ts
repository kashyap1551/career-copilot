import fs from "node:fs";
import path from "node:path";
import { makeLiveGenerate } from "../../lib/v2/live/openrouterModel";
import { prepareSet2 } from "../v2/set2Prepare";
import { CR107_RUN, phaseBMain } from "./phaseBMain";

// The command-line entry of `npm run interview:cr107` (CR-107): the three earlier interview pairs once more, with the new instruction (the coaching phrase). Cap US$0.30, its own folder and pages, its own go-word. The logic is phaseBMain.ts, tested with stand-ins. No test imports this file. The settings are loaded from .env.local by a Node
// built-in only for a real run; the file's contents are never printed and never read by anything but the process.

const root = process.cwd();
const read = (p: string) => (fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), "utf8") : null);

phaseBMain(
  {
    args: process.argv.slice(2),
    env: process.env,
    loadEnv: () => {
      try {
        process.loadEnvFile(path.join(root, ".env.local"));
      } catch {
        // no file: the variables may be set another way
      }
    },
    read,
    write: (p, text) => {
      fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
      fs.writeFileSync(path.join(root, p), text);
    },
    set: () => prepareSet2(read),
    generate: () => makeLiveGenerate(),
    out: (t) => void process.stdout.write(t),
    err: (t) => void process.stderr.write(t),
  },
  CR107_RUN,
).then(
  (code) => {
    process.exitCode = code;
  },
  () => {
    console.error("The run stopped on an unexpected error.");
    process.exitCode = 1;
  },
);
