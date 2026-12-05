import { buildPackRequest, type PackBuild, type PackPick } from "../engine/packInput";
import type { BuiltProfile } from "./profile";

// CR-32: what an interview pack would send, from what the page holds: the fit report's picks and the profile in use. Pure code: no AI, no network. With no
// profile (a typed list of skills) there are no CV lines, so there is no pack. A saved profile holds only the lines its skills cite.
export function packInputFor(title: string, company: string | null, picks: PackPick[] | undefined, built: BuiltProfile | null): PackBuild {
  if (!built || !picks) return { kind: "nothing" };
  const skillLines = [
    ...built.profile.skills.flatMap((s) => (s.kind === "have" && s.evidence ? [s.evidence.line] : [])),
    ...(built.unlistedKept ?? []).map((k) => k.evidence.line),
  ].sort((a, b) => a - b);
  return buildPackRequest({ title, company: company ?? "", picks, cvLines: built.profile.cvLines, skillLines: [...new Set(skillLines)] });
}
