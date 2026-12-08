import fs from "node:fs";
import path from "node:path";
import { randomInt } from "node:crypto";
import { callModel } from "../../lib/v2/callModel";
import { makeGenerate } from "./openrouter";
import { DAY0B_CONFIG, day0Main } from "./day0Main";

// The command-line entry of `npm run v2:day0b` (CR-45b). The logic is scripts/v2/day0Main.ts with DAY0B_CONFIG, tested with a stand-in model. No test imports this file.
// One model (`--model qwen/qwen3.8-27b` picks the other), the added prompt rules, 150,000 tokens at most. CR-45c: the same command goes on where it stopped (only what is missing or
// failed is asked); it is paced by the last 60 seconds' tokens and waits after a 429 that names a wait, up to 3 times for one call; a daily limit stops it cleanly (lib/v2/pacer.ts).

const root = process.cwd();
const generate = makeGenerate(); // CR-59: these models go to Groq as before; a refused call keeps the service's words

day0Main(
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
    read: (p) => (fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), "utf8") : null),
    write: (p, text) => {
      fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
      fs.writeFileSync(path.join(root, p), text);
    },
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
  },
  DAY0B_CONFIG,
).then(
  (code) => {
    process.exitCode = code;
  },
  () => {
    console.error("The Day 0B run stopped on an unexpected error.");
    process.exitCode = 1;
  },
);
