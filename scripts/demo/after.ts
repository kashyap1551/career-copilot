import fs from "node:fs";
import path from "node:path";
import { makeLiveGenerate } from "../../lib/v2/live/openrouterModel";
import { demoAfterMain } from "./afterRun";

// The command-line entry of `npm run demo:after` (CR-120): advice and interview prep for 2 demo ads, cap US$0.30, typed by the owner. The logic is afterRun.ts and scripts/hard/hardMain.ts, tested with stand-ins. No
// test imports this file. The settings are loaded from .env.local by a Node built-in only for a real run; the file's contents are never printed and never read by anything but the process.

const root = process.cwd();
const read = (p: string) => (fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), "utf8") : null);

demoAfterMain({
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
  generate: () => makeLiveGenerate(),
  out: (t) => void process.stdout.write(t),
  err: (t) => void process.stderr.write(t),
}).then(
  (code) => {
    process.exitCode = code;
  },
  () => {
    console.error("The run stopped on an unexpected error.");
    process.exitCode = 1;
  },
);
