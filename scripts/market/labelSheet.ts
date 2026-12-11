import fs from "node:fs";
import path from "node:path";
import { SKILL_NAMES } from "../../lib/v2/market/skillNames";
import { SET2_DIR } from "../../lib/v2/set2";
import { pickRequirements, sheetHtml } from "./labelSheetMain";
import { LABEL_ITEMS } from "./phaseBMain";

// The command-line entry of `npm run market:label-sheet` (CR-87): the requirements come from the ad readings Set 2 saved on this computer. They are real ads' words, so the sheet is written under
// private/ (git ignores it) and nothing of it is printed. No AI call, no network.

const root = process.cwd();
const dir = path.join(root, SET2_DIR, "B");
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^ad-s2-\d{2}\.json$/.test(f)).sort() : [];
const ads = files.flatMap((f) => {
  const saved = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as { data?: { requirements: { group: string; type: string; quote: string; summary: string }[] } };
  return saved.data ? [{ id: f.slice("ad-".length, -".json".length), requirements: saved.data.requirements }] : [];
});
const items = pickRequirements(ads, 50);

if (items.length === 0) {
  console.error("No saved ad readings of Set 2 on this computer, so there is nothing to label.");
  process.exitCode = 1;
} else {
  fs.mkdirSync(path.join(root, "private"), { recursive: true });
  fs.writeFileSync(path.join(root, LABEL_ITEMS), `${JSON.stringify(items, null, 1)}\n`);
  fs.writeFileSync(path.join(root, "private/market-labels.html"), sheetHtml(items, SKILL_NAMES));
  console.log(`${items.length} requirements from ${ads.length} ads. Open private/market-labels.html in a browser.`);
}
