import { SET2_DIR } from "../../lib/v2/set2";
import { costOf, loadRun, score, type Saved } from "../v2/day0Main";
import type { Prepared } from "../v2/day0Prepare";
import { buildResults } from "../v2/day0Report";
import { RULE } from "../v2/set2Main";
import { ARMS, PHASE_B_DIR } from "./phaseBMain";

// CR-87 Phase B: Set 2's own scoring (unchanged: same keys, same code rules, same bars), once for each model's saved answers. The CV readings are Set 2's saved ones for every model, so that only
// the ad reading and the matching differ. No call, no network. No word of an ad or a CV goes into the text: errors are named by kind and pair.

const MODELS = [
  { title: "Current: Claude Sonnet 5.5 through OpenRouter (the saved run of Set 2)", dir: SET2_DIR },
  ...ARMS.map((a) => ({ title: `${a.model}, Anthropic API`, dir: `${PHASE_B_DIR}/${a.name}` })),
];

export function scoreArms(p: Prepared, read: (path: string) => string | null): string {
  return MODELS.map(({ title, dir }) => {
    const run = loadRun("B", p, dir, read);
    const cvCosts: typeof run.costs = [];
    for (const cv of p.cvs) {
      const [first, facts] = (["cv", "cvfacts"] as const).map((kind) => {
        const text = read(`${SET2_DIR}/B/${kind}-${cv.id}.json`);
        if (text === null) return null;
        const saved = JSON.parse(text) as Saved;
        cvCosts.push(costOf(kind, cv.id, saved));
        return saved;
      });
      run.cvs[cv.id] =
        first?.data && facts?.data
          ? { ...first, usage: { inputTokens: first.usage.inputTokens + facts.usage.inputTokens, outputTokens: first.usage.outputTokens + facts.usage.outputTokens }, seconds: first.seconds + facts.seconds, data: { ...(first.data as object), ...(facts.data as object) } }
          : null;
    }
    run.costs = [...cvCosts, ...run.costs.filter((c) => c.kind !== "cv")];
    const scored = score("B", p, run, run.costs.reduce((n, c) => n + c.tokens, 0), RULE);
    const result = { ...scored, worst: scored.worst.map((w) => ({ kind: w.kind, pair: w.pair, text: "(not copied here: the text is in the local answers)" })) };
    return buildResults([result], { stoppedBy: null, title, intro: `Set 2's scoring on ${p.pairs.length} pairs. Times are not comparable: a batch answers when it likes.` });
  }).join("\n\n");
}
