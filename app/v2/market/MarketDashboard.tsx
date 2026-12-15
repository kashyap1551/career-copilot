// CR-87: the market view's figures, every one counted by lib/v2/market/count.ts from the saved checks. No state and no request, so the demo draws it on the server and the real page in the browser.
// Counts only, never a percentage. Each bar has its count written beside it, so nothing is told by colour alone.

import { bestRoles, kindTable, opensMost, skillTable, type SkillRow } from "@/lib/v2/market/count";
import type { CountedKind } from "@/lib/v2/market/lineTypes";
import { skillKey } from "@/lib/v2/market/skillMap";
import { countsAsSkill, isAskable, type MarketAd, type MarketRow } from "@/lib/v2/market/types";
import * as W from "@/lib/v2/market/wording";
import RenameGroup from "./RenameGroup";

export const adName = (ad: MarketAd) => [ad.title ?? W.MARKET_NO_TITLE, ad.company].filter(Boolean).join(", ");

// two parts of one bar, as parts of all the ads: the same scale for "ask" and "meet", so the two can be compared
function Bar({ strong, light, total, colour }: { strong: number; light: number; total: number; colour: string }) {
  const part = (n: number) => `${(n / total) * 100}%`;
  return (
    <span aria-hidden={true} className="flex h-2 w-full gap-0.5">
      {strong > 0 && <span className="rounded-sm" style={{ width: part(strong), background: colour }} />}
      {light > 0 && <span className="rounded-sm" style={{ width: part(light), background: colour, opacity: 0.45 }} />}
    </span>
  );
}

// CR-102: what the person can change. Without it (the demo) the lines are not shown and nothing can be moved.
export type Edit = { move: (adId: string, rowId: string, skill: string | null) => void; rename: (from: string, to: string) => boolean };
type Line = { ad: MarketAd; row: MarketRow };
const NONE = "\u0001not-a-skill"; // the choice "Not a skill", which no group name can be

const linesWhere = (ads: MarketAd[], keep: (r: MarketRow) => boolean): Line[] => ads.flatMap((ad) => ad.rows.filter(keep).map((row) => ({ ad, row })));

// the ad lines of a group or a kind, each with a choice of where else it belongs
function Lines({ lines, groups, edit }: { lines: Line[]; groups: string[]; edit: Edit }) {
  return (
    <details className="sm:col-span-3">
      <summary className="cursor-pointer small py-1">{W.MARKET_LINES_SHOW(lines.length)}</summary>
      <ul className="flex flex-col gap-3 pt-2">
        {lines.map(({ ad, row }) => (
          <li key={`${ad.id}\n${row.id}`} className="flex flex-col gap-1 border-l-2 border-[var(--border-subtle)] pl-3">
            <span className="small muted">{adName(ad)}</span>
            <span className="small">{row.quote}</span>
            <select
              className="input small w-full max-w-xs"
              aria-label={W.MARKET_MOVE_LABEL(row.summary)}
              value=""
              onChange={(e) => {
                if (e.target.value !== "") edit.move(ad.id, row.id, e.target.value === NONE ? null : e.target.value);
              }}
            >
              <option value="">{W.MARKET_MOVE_PICK}</option>
              {groups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
              <option value={NONE}>{W.MARKET_NOT_A_SKILL}</option>
            </select>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Skill({ line, total, lines, groups, edit }: { line: SkillRow; total: number; lines?: Line[]; groups: string[]; edit?: Edit }) {
  return (
    <li className="grid gap-x-4 gap-y-1 py-3 sm:grid-cols-[11rem_1fr_1fr]">
      <span className="flex flex-col items-start gap-1">
        <span className="font-medium">{line.skill}</span>
        {edit && <RenameGroup name={line.skill} rename={edit.rename} />}
      </span>
      <span className="flex flex-col gap-1">
        <span className="small tabular-nums">
          <span className="muted sm:sr-only">{W.MARKET_ASKED_LABEL}: </span>
          {W.MARKET_ASKED(line.asked, total, line.asMust, line.asNice)}
        </span>
        <Bar strong={line.asMust} light={line.asNice} total={total} colour="var(--ink-tertiary)" />
      </span>
      <span className="flex flex-col gap-1">
        <span className="small tabular-nums">
          <span className="muted sm:sr-only">{W.MARKET_MET_LABEL}: </span>
          {W.MARKET_MET(line.met, line.asked, line.partly, line.cantTell)}
        </span>
        <Bar strong={line.met} light={line.partly} total={total} colour="var(--accent)" />
      </span>
      {edit && lines && lines.length > 0 && <Lines lines={lines} groups={groups} edit={edit} />}
    </li>
  );
}

// CR-100: `skills` false: the skills have not been grouped yet, so the two parts that are made of skills wait for it; the ranking of the ads does not need them
export default function MarketDashboard({ ads, skills: showSkills = true, edit }: { ads: MarketAd[]; skills?: boolean; edit?: Edit }) {
  const skills = skillTable(ads);
  const groups = skills.map((s) => s.skill);
  const kinds = kindTable(ads);
  const kindName: Record<CountedKind, string> = { years: W.MARKET_KIND_YEARS, degree: W.MARKET_KIND_DEGREE, language: W.MARKET_KIND_LANGUAGE };
  const notCounted = linesWhere(ads, (r) => isAskable(r) && (r.kind === "trait" || r.kind === "other"));
  const fits = bestRoles(ads);
  const openers = opensMost(ads);
  const named = new Map(ads.map((a) => [a.id, adName(a)]));
  return (
    <>
      {showSkills && (
        <section aria-labelledby="market-skills" className="card flex flex-col gap-3">
          <h2 id="market-skills" className="section-title">
            {W.MARKET_SKILLS_TITLE}
          </h2>
          <p className="muted small">{W.MARKET_LEGEND}</p>
          <div className="small muted hidden gap-x-4 sm:grid sm:grid-cols-[11rem_1fr_1fr]" aria-hidden={true}>
            <span />
            <span>{W.MARKET_ASKED_LABEL}</span>
            <span>{W.MARKET_MET_LABEL}</span>
          </div>
          {edit && <p className="muted small">{W.MARKET_EDIT_NOTE}</p>}
          <ul className="divide-y divide-[var(--border-subtle)]" data-testid="market-skill-list">
            {skills.map((line) => (
              <Skill key={line.skill} line={line} total={ads.length} groups={groups} edit={edit} lines={linesWhere(ads, (r) => countsAsSkill(r) && r.skill !== null && skillKey(r.skill) === skillKey(line.skill))} />
            ))}
          </ul>
        </section>
      )}

      {showSkills && kinds.length > 0 && (
        <section aria-labelledby="market-kinds" className="card flex flex-col gap-3">
          <h2 id="market-kinds" className="section-title">
            {W.MARKET_KINDS_TITLE}
          </h2>
          <p className="muted small">{W.MARKET_KINDS_NOTE}</p>
          <ul className="divide-y divide-[var(--border-subtle)]" data-testid="market-kind-list">
            {kinds.map((k) => (
              <li key={k.kind} className="grid gap-x-4 gap-y-1 py-3 sm:grid-cols-[11rem_1fr_1fr]">
                <span className="font-medium">{kindName[k.kind]}</span>
                <span className="small tabular-nums">{W.MARKET_ASKED(k.asked, ads.length, k.asMust, k.asNice)}</span>
                <span className="small tabular-nums">{W.MARKET_MET(k.met, k.asked, k.partly, k.cantTell)}</span>
                {edit && <Lines lines={linesWhere(ads, (r) => isAskable(r) && r.kind === k.kind)} groups={groups} edit={edit} />}
              </li>
            ))}
          </ul>
        </section>
      )}

      {showSkills && edit && notCounted.length > 0 && (
        <section aria-labelledby="market-not-counted" className="card flex flex-col gap-3">
          <h2 id="market-not-counted" className="section-title">
            {W.MARKET_NOT_COUNTED_TITLE}
          </h2>
          <p className="muted small">{W.MARKET_NOT_COUNTED_NOTE}</p>
          <ul>
            <li className="grid">
              <Lines lines={notCounted} groups={groups} edit={edit} />
            </li>
          </ul>
        </section>
      )}

      <section aria-labelledby="market-fits" className="card flex flex-col gap-3">
        <h2 id="market-fits" className="section-title">
          {W.MARKET_FITS_TITLE}
        </h2>
        <ol className="flex list-decimal flex-col gap-2 pl-5" data-testid="market-fit-list">
          {fits.map(({ ad, verdict }) => (
            <li key={ad.id}>
              <span className="font-medium">{adName(ad)}</span>
              <span className="muted small">
                {" "}
                · {verdict.level} · {W.MARKET_MUSTS(verdict.mustMet, verdict.mustJudged, verdict.mustTotal)}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {showSkills && (
        <section aria-labelledby="market-openers" className="card flex flex-col gap-3">
          <h2 id="market-openers" className="section-title">
            {W.MARKET_OPENERS_TITLE}
          </h2>
          <p className="muted small">{W.MARKET_OPENERS_NOTE}</p>
          {openers.length === 0 ? (
            <p>{W.MARKET_NO_OPENERS}</p>
          ) : (
            <ol className="flex list-decimal flex-col gap-2 pl-5" data-testid="market-opener-list">
              {openers.map((o) => (
                <li key={o.skill}>
                  <span className="font-medium">{o.skill}</span> {W.MARKET_OPENS(o.adIds.length)}
                  <span className="muted small">: {o.adIds.map((id) => named.get(id)).join("; ")}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
    </>
  );
}
