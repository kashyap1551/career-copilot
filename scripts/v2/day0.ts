import fs from "node:fs";
import path from "node:path";
import { randomInt } from "node:crypto";
import { callModel } from "../../lib/v2/callModel";
import { makeGenerate } from "./openrouter";
import { day0Main } from "./day0Main";

// The command-line entry of `npm run v2:day0` (CR-44). The logic is in scripts/v2/day0Main.ts, tested with a stand-in model. No test imports this file.
// The settings are loaded from .env.local by a Node built-in; the file's contents are never printed and never read by anything but the process.

const root = process.cwd();
const generate = makeGenerate(); // CR-59: these models go to Groq as before; a refused call keeps the service's words

day0Main({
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
  // the models endpoint: no tokens are used
  listModels: async () => {
    const response = await fetch("https://api.groq.com/openai/v1/models", { headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` } });
    if (!response.ok) return [];
    const body = (await response.json()) as { data?: { id?: string }[] };
    return (body.data ?? []).map((m) => m.id ?? "");
  },
  call: (a) => callModel({ ...a, generate }),
  coin: () => randomInt(2) === 0,
  sleep: (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  now: () => Date.now(),
  out: (t) => void process.stdout.write(t),
  err: (t) => void process.stderr.write(t),
}).then(
  (code) => {
    process.exitCode = code;
  },
  () => {
    console.error("The Day 0 run stopped on an unexpected error.");
    process.exitCode = 1;
  },
);
