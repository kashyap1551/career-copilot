import { vi } from "vitest";
import type * as view from "../../lib/cv/engineView";
import type * as engine from "../../lib/engine/match";
import type * as ruled from "../../lib/v2/cantTellRule";
import type * as live from "../../lib/v2/live/pipeline";
import { unprovenEngine, unprovenLive, unprovenRuled, unprovenView } from "./proofRules";

// CR-66 B3: THE ZERO-TOLERANCE GATE. For the whole test run, the four places that build a result are the real ones with one check after them: a "met" or "partly" that shows no proof throws, in whichever
// test fed it. So every fixture and fake answer the tests use is covered, and so is every one added later.

const refuse = (where: string, found: string[]) => {
  if (found.length > 0) throw new Error(`CR-66 proof gate: ${where} built a "met" or "partly" with no proof (${found.join(", ")})`);
};

vi.mock("@/lib/v2/cantTellRule", async (original) => {
  const real = await original<typeof ruled>();
  const checkMatchWithRule: typeof real.checkMatchWithRule = (answer, requirements, lines, options) => {
    const rows = real.checkMatchWithRule(answer, requirements, lines, options);
    refuse("checkMatchWithRule", unprovenRuled(rows, lines));
    return rows;
  };
  return { ...real, checkMatchWithRule };
});

vi.mock("@/lib/v2/live/pipeline", async (original) => {
  const real = await original<typeof live>();
  const runLiveCheck: typeof real.runLiveCheck = async (input, deps) => {
    const out = await real.runLiveCheck(input, deps);
    refuse("runLiveCheck", unprovenLive(out.report));
    return out;
  };
  return { ...real, runLiveCheck };
});

vi.mock("@/lib/engine/match", async (original) => {
  const real = await original<typeof engine>();
  const checkRequirement: typeof real.checkRequirement = (profile, requirement) => {
    const result = real.checkRequirement(profile, requirement);
    refuse("checkRequirement", unprovenEngine([result], profile));
    return result;
  };
  const match: typeof real.match = (profile, job) => {
    const result = real.match(profile, job);
    refuse("match", unprovenEngine([...result.musts, ...result.nices], profile));
    return result;
  };
  return { ...real, checkRequirement, match };
});

vi.mock("@/lib/cv/engineView", async (original) => {
  const real = await original<typeof view>();
  const engineView: typeof real.engineView = (job, built, extras) => {
    const out = real.engineView(job, built, extras);
    refuse("engineView", unprovenView(out));
    return out;
  };
  return { ...real, engineView };
});
