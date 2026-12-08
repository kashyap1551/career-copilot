import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { allPairKeys, keyTemplate, type ToolDeps } from "./set2Tools";

// The command-line entry of `npm run v2:set2:key` (CR-52 part E). The logic is scripts/v2/set2Tools.ts, tested with in-memory files; no test imports this file. "git ignores it" is asked of git itself.
const root = process.cwd();
const deps: ToolDeps = {
  args: process.argv.slice(2),
  read: (p) => {
    const full = path.isAbsolute(p) ? p : path.join(root, p);
    return fs.existsSync(full) && fs.statSync(full).isFile() ? fs.readFileSync(full, "utf8") : null;
  },
  write: (p, text) => {
    fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
    fs.writeFileSync(path.join(root, p), text);
  },
  isIgnored: (p) => spawnSync("git", ["check-ignore", "-q", "--", p], { cwd: root }).status === 0,
  out: (t) => void process.stdout.write(t),
  err: (t) => void process.stderr.write(t),
};
process.exitCode = process.argv.includes("--all-pairs") ? allPairKeys(deps) : keyTemplate(deps);
