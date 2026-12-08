import fs from "node:fs";
import path from "node:path";
import { callModel } from "../../lib/v2/callModel";
import { makeGenerate } from "./openrouter";
import { match1Main } from "./match1Main";

// The command-line entry of `npm run v2:match1` (CR-47 part C). The logic is scripts/v2/match1Main.ts, tested with a stand-in model. No test imports this file.
// The settings are loaded from .env.local by a Node built-in only for a real run; the file's contents are never printed and never read by anything but the process.

const root = process.cwd();
const generate = makeGenerate(); // CR-59: these models go to Groq as before; a refused call keeps the service's words

match1Main({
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
  sleep: (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  now: () => Date.now(),
  out: (t) => void process.stdout.write(t),
  err: (t) => void process.stderr.write(t),
}).then(
  (code) => {
    process.exitCode = code;
  },
  () => {
    console.error("The Match 1 run stopped on an unexpected error.");
    process.exitCode = 1;
  },
);
