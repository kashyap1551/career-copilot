import fs from "node:fs";
import path from "node:path";
import { callModel } from "../../lib/v2/callModel";
import { makeGenerate } from "./openrouter";
import { cv2Main } from "./cv2Main";

// The command-line entry of `npm run v2:cv2` (CR-45c). The logic is in scripts/v2/cv2Main.ts, tested with a stand-in model. No test imports this file.
// The settings are loaded from .env.local by a Node built-in; the file's contents are never printed. The real call is lib/v2/callModel.ts.

const root = process.cwd();
const generate = makeGenerate(); // CR-59: these models go to Groq as before; a refused call keeps the service's words

cv2Main({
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
  sleep: (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  now: () => Date.now(),
  out: (t) => void process.stdout.write(t),
  err: (t) => void process.stderr.write(t),
}).then(
  (code) => {
    process.exitCode = code;
  },
  () => {
    console.error("CV-2 stopped on an unexpected error.");
    process.exitCode = 1;
  },
);
