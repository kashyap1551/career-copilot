import fs from "node:fs";
import path from "node:path";
import { captureBulletsRequestBody } from "../lib/ai/bulletsRequestBody";
import { writeBulletsForEval } from "../lib/ai/writeBullets";
import { requestHash } from "../lib/engine/evalFingerprint";
import { demoBulletsMain } from "./demoBulletsMain";

// The command-line entry of `npm run demo:bullets` (CR-22). It is the ONLY place the real writer (the AI call) is wired in; the logic is in
// scripts/demoBulletsMain.ts, tested with a fake writer. The writer is the one of the bullets eval: the same call and the same checks as /api/bullets, and
// also the AI's words of every dropped bullet. No test imports this file.
//
//   npm run demo:bullets                                         prints what a run would do. No AI call, no settings file read.
//   AI_ENABLED=true DEMO_BULLETS_GO=yes npm run demo:bullets     the real run, typed by the owner.

const root = process.cwd();
const prepared = path.join(root, "lib", "demo", "preparedBullets.json");

demoBulletsMain({
  env: process.env,
  // Load the settings from .env.local into this process (a Node built-in). The file's contents are never printed.
  loadEnv: () => {
    try {
      process.loadEnvFile(path.join(root, ".env.local"));
    } catch {
      // No file: the variables may be set another way.
    }
  },
  requestHash: async () => requestHash(await captureBulletsRequestBody()).slice(0, 10), // no network: a fake fetch records the body
  write: (pairs, show) => writeBulletsForEval(pairs, show),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now: () => Date.now(),
  readFile: () => (fs.existsSync(prepared) ? fs.readFileSync(prepared, "utf8") : null),
  // Written beside the file and moved over it, so a stopped run never leaves half a file.
  writeFile: (text) => {
    fs.writeFileSync(`${prepared}.new`, text);
    fs.renameSync(`${prepared}.new`, prepared);
  },
  save: (name, text) => {
    const dir = path.join(root, "eval-runs"); // gitignored; never committed
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, name);
    fs.writeFileSync(file, text);
    return path.relative(root, file);
  },
  out: (text) => void process.stdout.write(text),
  err: (text) => void process.stderr.write(text),
}).then(
  (code) => {
    process.exitCode = code;
  },
  () => {
    console.error("The demo bullets run stopped on an unexpected error.");
    process.exitCode = 1;
  },
);
