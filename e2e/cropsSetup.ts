import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

// ST-7b: before the pictures are made again: keep the ones of the ST-6b look once, as st6b-*.png beside them (never overwritten), and empty the
// send folder.
export default function keep() {
  const root = join("e2e", "screenshots", "review-crops");
  for (const size of ["desktop", "phone"]) {
    const dir = join(root, size);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)) {
      if (!name.endsWith(".png") || name.startsWith("before-") || name.startsWith("st6b-")) continue;
      const copy = join(dir, `st6b-${name}`);
      if (!existsSync(copy)) copyFileSync(join(dir, name), copy);
    }
  }
  rmSync(join(root, "send"), { recursive: true, force: true });
  mkdirSync(join(root, "send"), { recursive: true });
}
