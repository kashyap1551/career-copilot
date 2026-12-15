// CR-87: the market view's figures, every one counted by lib/v2/market/count.ts from the saved checks. No state and no request, so the demo draws it on the server and the real page in the browser.
// Counts only, never a percentage. Each bar has its count written beside it, so nothing is told by colour alone.

import { bestRoles, opensMost, skillTable, type SkillRow } from "@/lib/v2/market/count";
import type { MarketAd } from "@/lib/v2/market/types";
import * as W from "@/lib/v2/market/wording";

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

function Skill({ line, total }: { line: SkillRow; total: number }) {
  return (
    <li className="grid gap-x-4 gap-y-1 py-3 sm:grid-cols-[11rem_1fr_1fr]">
      <span className="font-medium">{line.skill}</span>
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
    </li>
  );
}

// CR-100: `skills` false: the skills have not been grouped yet, so the two parts that are made of skills wait for it; the ranking of the ads does not need them
export default function MarketDashboard({ ads, skills: showSkills = true }: { ads: MarketAd[]; skills?: boolean }) {
  const skills = skillTable(ads);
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
          <ul className="divide-y divide-[var(--border-subtle)]" data-testid="market-skill-list">
            {skills.map((line) => (
              <Skill key={line.skill} line={line} total={ads.length} />
            ))}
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
