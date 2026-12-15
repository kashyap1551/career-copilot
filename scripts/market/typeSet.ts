import fs from "node:fs";
import path from "node:path";
import { pickSet, sheetHtml, type ReadAd } from "./typeSetMain";

// The command-line entry of `npm run market:type-sheet` (CR-102): the lines come from the ad readings saved on this computer for ads that are NOT in Set 2. They are real ads' words, so the sheet and the
// list of its lines are written under private/ (git ignores it) and nothing of them is printed. No AI call, no network, and no answer of an AI is on the sheet.

export const READINGS_DIR = "local-data/v2-day0c/D";
export const SET_ITEMS = "private/cr102-items.json";
export const SET_SHEET = "private/label-sheet.html";

const root = process.cwd();
const dir = path.join(root, READINGS_DIR);
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^ad-.+\.json$/.test(f)).sort() : [];
const ads: ReadAd[] = files.flatMap((f) => {
  const saved = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as { data?: { requirements: ReadAd["requirements"] } };
  return saved.data ? [{ id: f.slice("ad-".length, -".json".length), requirements: saved.data.requirements }] : [];
});
const items = pickSet(ads);

if (items.length === 0) {
  console.error("No saved ad readings on this computer, so there is nothing to label.");
  process.exitCode = 1;
} else {
  fs.mkdirSync(path.join(root, "private"), { recursive: true });
  fs.writeFileSync(path.join(root, SET_ITEMS), `${JSON.stringify(items, null, 1)}\n`);
  fs.writeFileSync(path.join(root, SET_SHEET), sheetHtml(items));
  console.log(`${items.length} lines from ${new Set(items.map((i) => i.ad)).size} ads. Open private/label-sheet.html in a browser.`);
}
