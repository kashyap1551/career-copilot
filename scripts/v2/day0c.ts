import fs from "node:fs";
import path from "node:path";
import { randomInt } from "node:crypto";
import { callModel } from "../../lib/v2/callModel";
import { makeGenerate } from "./openrouter";
import { day0cMain } from "./day0cMain";

// The command-line entry of `npm run v2:day0c` (CR-50 part D). The logic is scripts/v2/day0cMain.ts, tested with a stand-in model. No test imports this file.
// The settings are loaded from .env.local by a Node built-in only for a real run; the file's contents are never printed and never read by anything but the process.

const root = process.cwd();
const generate = makeGenerate(); // OpenRouter models: the privacy option in every request; the others: Groq

day0cMain({
  args: process.argv.slice(2),
  env: process.env,
  loadEnv: () => {
    try {
      process.loadEnvFile(path.join(root, ".env.local"));
    } catch {
      // no file: the variables may be set another way
    }
  },
  read: (p) => (fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), "utf8") : null),
  write: (p, text) => {
    fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
    fs.writeFileSync(path.join(root, p), text);
  },
  call: (a) => callModel({ ...a, generate }),
  shuffle: (items) => {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  },
  sleep: (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  now: () => Date.now(),
  out: (t) => void process.stdout.write(t),
  err: (t) => void process.stderr.write(t),
}).then(
  (code) => {
    process.exitCode = code;
  },
  () => {
    console.error("The Day 0C run stopped on an unexpected error.");
    process.exitCode = 1;
  },
);
