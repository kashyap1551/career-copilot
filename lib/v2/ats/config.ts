// CR-89: the CV file check's switch. Pure; read when called, never at load.
//   ATS_ENABLED  "true" turns the page on, and only when V2_ENABLED is on too. Unset: the page does not exist.
// BEFORE the owner turns it on: the words and the privacy lines in docs/ats/WORDS-TO-APPROVE.md.

import { liveEnabled, type Env } from "../live/config";

export const atsEnabled = (env: Env = process.env): boolean => liveEnabled(env) && env.ATS_ENABLED?.trim().toLowerCase() === "true";
