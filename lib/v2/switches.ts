// CR-101: the four switches that change what the check's page offers, read together when called, never at load. Each is on only with V2_ENABLED and its own word: none needs another.
import { atsEnabled } from "./ats/config";
import { interviewEnabled } from "./interview/config";
import type { Env } from "./live/config";
import { gapsEnabled, marketEnabled } from "./market/config";

export type Switches = { market: boolean; gaps: boolean; interview: boolean; ats: boolean };

export function switchesOf(env: Env = process.env): Switches {
  return { market: marketEnabled(env), gaps: gapsEnabled(env), interview: interviewEnabled(env), ats: atsEnabled(env) };
}
