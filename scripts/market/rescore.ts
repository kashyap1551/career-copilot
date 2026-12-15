import fs from "node:fs";
import path from "node:path";
import type { SkillMapAnswer } from "../../lib/v2/market/mapping";
import { LABEL_ITEMS, LABELS, PHASE_B_DIR } from "./phaseBMain";
import { scoreLabels, scoreWithMap } from "./skillScore";

// CR-88: `npm run market:rescore`: bar B2 again, on the answers CR-87's Phase B saved on this computer, by the old rule and by rule 2. No AI call, no network, no settings file. It prints row keys and
// skill names, never a requirement's words.

const read = <T>(p: string): T => JSON.parse(fs.readFileSync(path.join(process.cwd(), p), "utf8")) as T;

try {
  const items = read<{ key: string; type: string; summary: string; quote: string }[]>(LABEL_ITEMS);
  const answers = [1, 2].flatMap((n) => read<{ data: SkillMapAnswer }>(`${PHASE_B_DIR}/extra/map-${n}.json`).data.items);
  const said = new Map(answers.map((a) => [a.id, a.skill]));
  const score = scoreLabels(items, read<Record<string, string>>(LABELS), items.map((_, i) => said.get(`R${i + 1}`) ?? null));
  const shown = (s: string | null) => s || "no skill";
  const app = scoreWithMap(items, read<Record<string, string>>(LABELS), items.map((_, i) => said.get(`R${i + 1}`) ?? null));
  console.log(`CR-96, the app's own naming: ${app.agreed} of ${app.labelled}. Missed:\n${app.missed.map((r) => `  ${r.key}: ${shown(r.mine)} / ${shown(r.said)}`).join("\n")}\n`);
  console.log(`Old rule: ${score.old} of ${score.labelled}. Rule 2: ${score.rule2} of ${score.labelled}. The bar is 45 of 50.\n`);
  console.log(`Agree under rule 2 only:\n${score.rows.filter((r) => r.rule2 && !r.old).map((r) => `  ${r.key}: ${shown(r.mine)} / ${shown(r.said)}`).join("\n")}\n`);
  console.log(`Still disagree:\n${score.rows.filter((r) => !r.rule2).map((r) => `  ${r.key}: ${shown(r.mine)} / ${shown(r.said)}`).join("\n")}`);
} catch {
  console.error("The saved answers or your labels are not on this computer, so nothing can be scored.");
  process.exitCode = 1;
}
