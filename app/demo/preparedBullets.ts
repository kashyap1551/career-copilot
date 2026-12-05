import type { BuiltProfile } from "@/lib/cv/profile";
import { sameAd, type PreparedFile } from "@/lib/demo/prepared";
import type { Job } from "@/lib/engine/types";
import { bulletCandidatesSafe, checkAnswer, type ShownBullet } from "../bullets";

// CR-22: what the demo's bullets block shows for the ad on screen, in plain code. The pairs are the page's own for the ticks as they are NOW
// (`bulletCandidatesSafe`); a prepared bullet is taken only for a pair with the same requirement words and the same CV line, and it goes through the
// page's own check of an answer (`checkAnswer`) before it may be shown. Nothing here asks anything of anybody.

export type DemoBulletsState =
  | { kind: "hidden" } // no prepared file yet: the demo is as it was
  | { kind: "failed" }
  | { kind: "nothing" } // no pair: nothing to write from
  | { kind: "none" } // pairs, and no prepared bullet for them
  | { kind: "shown"; bullets: ShownBullet[] };

export function demoBullets(prepared: PreparedFile | null, job: Job, built: BuiltProfile | null): DemoBulletsState {
  if (prepared === null || prepared.ads.length === 0) return { kind: "hidden" };
  const candidates = bulletCandidatesSafe(job, built);
  if (candidates.kind === "failed") return { kind: "failed" };
  const pairs = candidates.pairs;
  if (pairs.length === 0) return { kind: "nothing" };
  const stored = prepared.ads.find((a) => sameAd(a, job))?.bullets ?? [];
  const answered = stored.flatMap((b) => {
    const pair = pairs.find((p) => p.line === b.line && p.requirement === b.requirement);
    return pair ? [{ pair: pair.id, text: b.text }] : [];
  });
  const { shown } = checkAnswer({ bullets: answered, dropped: [] }, pairs);
  return shown.length > 0 ? { kind: "shown", bullets: shown } : { kind: "none" };
}
