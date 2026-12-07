import { checkAdRead } from "../../lib/v2/check";
import type { AdLogistics, CvLogistics } from "../../lib/v2/logisticsRule";
import type { AdRead } from "../../lib/v2/schemas";
import { mapKeyToRead } from "../../lib/v2/score";
import type { ModelRun } from "./day0Main";
import type { Prepared } from "./day0Prepare";

// CR-53 part C: the POST HOC rescore of Day 0C's B answers (scripts/v2/rescoreCr53.ts). Those answers were read with the old prompts, so they hold none of the facts the logistics rule compares. The
// reviewer worked the facts out by hand for the 13 old logistics rows in CR-52 (from the ad keys and the CVs, in a git-ignored file). `withFacts` puts them into a COPY of the saved readings, so that
// the same scoring code applies the rule. Pure: no file, no AI, no network. Nothing is decided by the numbers it leads to: they are a measure on old answers, and SET-2 decides.

export type PosthocFacts = { cvs: Record<string, CvLogistics>; rows: { pair: string; req: string; ad: AdLogistics }[] };
export type PosthocRow = { pair: string; req: string; modelRequirement: string | null; modelType: string | null; ruleApplies: boolean };

export function withFacts(run: ModelRun, p: Prepared, facts: PosthocFacts): { run: ModelRun; rows: PosthocRow[] } {
  const copy = structuredClone(run);
  for (const [cvId, f] of Object.entries(facts.cvs)) {
    const saved = copy.cvs[cvId];
    if (saved?.data) saved.data = { ...(saved.data as object), place: f.place, availability: f.availability, permits: f.permits };
  }
  const rows: PosthocRow[] = [];
  for (const row of facts.rows) {
    const found = p.pairs.find((x) => x.pair.id === row.pair);
    if (!found) throw new Error(`the facts name the pair ${row.pair}, which is not in the set`);
    const keyIndex = found.ad.key.requirements.findIndex((r) => r.id === row.req);
    if (keyIndex < 0) throw new Error(`the facts name the requirement ${row.req} of pair ${row.pair}, which the ad key does not have`);
    if (found.ad.key.requirements[keyIndex].type !== "logistics") throw new Error(`${row.pair} ${row.req} is not a logistics requirement in the ad key`);
    const reading = copy.ads[found.ad.id]?.data as (AdRead & { requirements: { logistics?: AdLogistics | null }[] }) | undefined;
    const checked = reading ? checkAdRead(reading, found.ad.text) : [];
    const at = mapKeyToRead(found.ad.key, checked)[keyIndex];
    if (!reading || at < 0) {
      rows.push({ pair: row.pair, req: row.req, modelRequirement: null, modelType: null, ruleApplies: false });
      continue;
    }
    reading.requirements[at].logistics = row.ad;
    rows.push({ pair: row.pair, req: row.req, modelRequirement: checked[at].id, modelType: checked[at].type, ruleApplies: checked[at].type === "logistics" });
  }
  return { run: copy, rows };
}
