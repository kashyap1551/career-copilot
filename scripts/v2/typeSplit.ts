import { checkAdRead } from "../../lib/v2/check";
import { checkMatchWithRule, type RuleOptions } from "../../lib/v2/cantTellRule";
import { mapKeyToRead } from "../../lib/v2/score";
import { REQ_TYPES, type AdRead, type MatchAnswer } from "../../lib/v2/schemas";
import type { Status } from "../../lib/v2/verdict";
import type { ModelRun } from "./day0Main";
import type { Prepared } from "./day0Prepare";

// CR-48 part A.4: the matching bars split by the KEY's requirement type (tool, experience, education, quality, language, logistics). Counts only. The same comparison as lib/v2/score.ts
// (scorePair): a key requirement the model's ad reading did not find is not compared; a requirement with no result under its id counts as "can't tell".

export type TypeRow = { type: string; keyRows: number; compared: number; statusAgree: number; evidenceAgree: number };

const hasEvidence = (s: Status) => s === "met" || s === "partly";

export function typeSplit(p: Prepared, run: ModelRun, rule: RuleOptions): TypeRow[] {
  const rows: TypeRow[] = REQ_TYPES.map((type) => ({ type, keyRows: 0, compared: 0, statusAgree: 0, evidenceAgree: 0 }));
  for (const { pair, ad, cv, key } of p.pairs) {
    const reading = run.ads[ad.id]?.data as AdRead | undefined;
    const answer = run.matches[pair.id]?.data as MatchAnswer | undefined;
    if (!reading || !answer) continue;
    const checked = checkAdRead(reading, ad.text);
    const real = checked.filter((c) => c.inAd);
    const results = checkMatchWithRule(answer, real.map((c) => ({ id: c.id, type: c.type })), cv.lines.lines, rule);
    const map = mapKeyToRead(ad.key, checked);
    ad.key.requirements.forEach((k, i) => {
      const row = rows.find((r) => r.type === k.type)!;
      row.keyRows++;
      if (map[i] < 0) return;
      const ai = results.find((r) => r.requirement === checked[map[i]].id);
      const keyStatus = key.rows.find((r) => r.requirement === k.id)!.status;
      const aiStatus: Status = ai ? ai.status : "cant_tell";
      row.compared++;
      if (aiStatus === keyStatus) row.statusAgree++;
      if (hasEvidence(aiStatus) === hasEvidence(keyStatus)) row.evidenceAgree++;
    });
  }
  return rows;
}

const share = (num: number, den: number) => (den === 0 ? "n/a" : `${((100 * num) / den).toFixed(1)}% (${num} of ${den})`);

export function typeSplitTable(rows: TypeRow[]): string[] {
  const total = rows.reduce((a, r) => ({ type: "all", keyRows: a.keyRows + r.keyRows, compared: a.compared + r.compared, statusAgree: a.statusAgree + r.statusAgree, evidenceAgree: a.evidenceAgree + r.evidenceAgree }), { type: "all", keyRows: 0, compared: 0, statusAgree: 0, evidenceAgree: 0 });
  return ["| Type | Key rows | Compared | Status agrees | Evidence agrees |", "|---|---|---|---|---|", ...[...rows, total].map((r) => `| ${r.type} | ${r.keyRows} | ${r.compared} | ${share(r.statusAgree, r.compared)} | ${share(r.evidenceAgree, r.compared)} |`)];
}
