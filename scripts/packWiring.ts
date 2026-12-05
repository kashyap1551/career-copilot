import fs from "node:fs";
import path from "node:path";
import { capturePackRequestBody } from "../lib/ai/packRequestBody";
import { formatPackInput, INSTRUCTIONS_PACK, writePackForEval } from "../lib/ai/writePack";
import type { PackRequest } from "../lib/schemas/pack";
import type { PackWriter } from "./packScripts";

// CR-32: what the two command-line entries of the interview pack share: the real writer (the AI call), the settings loader and the saving. No test imports
// this file.

const root = process.cwd();
const MODEL = "openai/gpt-oss-120b"; // the model of the pin; a run uses GROQ_MODEL, and the guard refuses another one

export const write: PackWriter = (request) => writePackForEval(request);

// Load the settings from .env.local into this process (a Node built-in). The file's contents are never printed. Never called by a dry run.
export function loadEnv(): void {
  try {
    process.loadEnvFile(path.join(root, ".env.local"));
  } catch {
    // No file: the variables may be set another way.
  }
}

export async function requestBody(): Promise<Record<string, unknown>> {
  const had = process.env.GROQ_MODEL;
  if (!had) process.env.GROQ_MODEL = MODEL;
  try {
    return await capturePackRequestBody(); // no network: a fake fetch records the body
  } finally {
    if (!had) delete process.env.GROQ_MODEL;
  }
}

// About 4 characters a token; 400 for the answer format and the framing (docs/PLAN-INTERVIEW-PACK.md section 6).
export const estimate = (request: PackRequest) => Math.ceil((INSTRUCTIONS_PACK.length + formatPackInput(request).length) / 4) + 400;

export function save(name: string, text: string): string {
  const dir = path.join(root, "eval-runs"); // gitignored; never committed
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, name);
  fs.writeFileSync(file, text);
  return path.relative(root, file);
}

export const io = {
  sleep: (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  now: () => Date.now(),
  out: (text: string) => void process.stdout.write(text),
  err: (text: string) => void process.stderr.write(text),
};
