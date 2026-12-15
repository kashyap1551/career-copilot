import fs from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { prepareSet2 } from "../v2/set2Prepare";
import { phaseBMain } from "./phaseBMain";
import { scoreArms } from "./scoreArms";

// The command-line entry of `npm run market:phase-b` (CR-87). The logic is phaseBMain.ts, tested with stand-ins. No test imports this file. The settings are loaded from .env.local by a Node
// built-in only for a real run; the file's contents are never printed and never read by anything but the process.

const root = process.cwd();
const read = (p: string) => (fs.existsSync(path.join(root, p)) ? fs.readFileSync(path.join(root, p), "utf8") : null);

phaseBMain({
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
  batches: () => {
    // maxRetries 0: a batch is never sent twice by itself; the same command goes on from where it stopped
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, authToken: null, maxRetries: 0 });
    return {
      create: async (requests) => (await client.messages.batches.create({ requests })).id,
      ended: async (id) => (await client.messages.batches.retrieve(id)).processing_status === "ended",
      results: async (id) => {
        const lines = [];
        for await (const line of await client.messages.batches.results(id)) {
          lines.push({ custom_id: line.custom_id, result: line.result.type === "succeeded" ? { type: "succeeded" as const, message: line.result.message } : { type: line.result.type } });
        }
        return lines;
      },
    };
  },
  sleep: (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  out: (t) => void process.stdout.write(t),
  err: (t) => void process.stderr.write(t),
  report: scoreArms,
}).then(
  (code) => {
    process.exitCode = code;
  },
  () => {
    console.error("Phase B stopped on an unexpected error.");
    process.exitCode = 1;
  },
);
