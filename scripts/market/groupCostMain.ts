import { costMicro, HAIKU, SONNET, STEP_CONFIG } from "../../lib/v2/ai/steps";
import { estimateInput } from "../../lib/v2/budget";
import { GROUP_INSTRUCTIONS, groupPrompt, type GroupAd } from "../../lib/v2/market/group";

// CR-100: what one grouping pass costs for a Market view of 10, 25 and 50 saved ads. Pure arithmetic on the real instructions and the real prompt builder; no AI call, no network. The size of a requirement
// is the average of Set 2's 61 skill requirements (96 characters of summary and ad words together, measured by counting; the words themselves are not used). Rows per ad: 5 is Set 2's average (61 over 12
// ads); 8 is a heavier ad, an assumption. Tokens are estimated on the careful side (3 characters a token, as lib/v2/budget.ts does), so the real figure is likely lower.

const SCHEMA_ALLOWANCE = 1_500; // input tokens the estimate does not see: the answer's shape
export const SUMMARY_CHARS = 30;
export const QUOTE_CHARS = 66;
export const GROUPS_PER_REQUIREMENT = 0.6; // an assumption: about 6 groups for 10 requirements

const ads = (adCount: number, rows: number): GroupAd[] =>
  Array.from({ length: adCount }, (_, a) => ({ id: `a${a + 1}`, requirements: Array.from({ length: rows }, (_, r) => ({ id: `R${r + 1}`, type: "tool", summary: "s".repeat(SUMMARY_CHARS), quote: "q".repeat(QUOTE_CHARS) })) }));

export type Cost = { ads: number; rows: number; requirements: number; inputTokens: number; outputTokens: number; likelyMicro: number; worstMicro: number; haikuLikelyMicro: number };

export function groupCost(adCount: number, rows: number): Cost {
  const requirements = adCount * rows;
  const inputTokens = estimateInput(GROUP_INSTRUCTIONS.length + groupPrompt(ads(adCount, rows)).length) + SCHEMA_ALLOWANCE;
  // the answer: {"groups":[ + for each group {"skill":"<about 14 characters>","numbers":[]}, (about 48 characters) + for each number "123", (about 6 characters)
  const groups = Math.ceil(requirements * GROUPS_PER_REQUIREMENT);
  const outputTokens = Math.ceil((14 + groups * 48 + requirements * 6) / 3);
  return {
    ads: adCount,
    rows,
    requirements,
    inputTokens,
    outputTokens,
    likelyMicro: costMicro(SONNET, inputTokens, outputTokens)!,
    worstMicro: costMicro(SONNET, inputTokens, STEP_CONFIG.skillGroup.maxTokens)!,
    haikuLikelyMicro: costMicro(HAIKU, inputTokens, outputTokens)!,
  };
}

const usd = (micro: number) => `$${(micro / 1_000_000).toFixed(3)}`;

export function costTable(): string {
  const rowsOf = [5, 8];
  const lines = [
    "| Saved ads | Skill requirements per ad | Requirements | Tokens in (estimate) | Tokens out (estimate) | Likely cost with Sonnet 5.5 | Most it can cost (whole 8,000-token answer) | Haiku 5.5, for comparison |",
    "|---|---|---|---|---|---|---|---|",
  ];
  for (const rows of rowsOf) {
    for (const n of [10, 25, 50]) {
      const c = groupCost(n, rows);
      lines.push(`| ${n} | ${rows} | ${c.requirements} | ${c.inputTokens.toLocaleString("en-US")} | ${c.outputTokens.toLocaleString("en-US")} | ${usd(c.likelyMicro)} | ${usd(c.worstMicro)} | ${usd(c.haikuLikelyMicro)} |`);
    }
  }
  return lines.join("\n");
}
