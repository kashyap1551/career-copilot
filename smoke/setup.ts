import { mkdirSync, writeFileSync } from "node:fs";

// CR-76, before a run: an empty list of findings, and the folder of the pictures (git ignores it).
export default function setup() {
  mkdirSync("test-results/live", { recursive: true });
  mkdirSync("screenshots/cr-76", { recursive: true });
  writeFileSync("test-results/live/findings.jsonl", "");
}
