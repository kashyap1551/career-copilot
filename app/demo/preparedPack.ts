import { skills } from "@/fixtures/skills";
import { sameAd } from "@/lib/demo/prepared";
import type { PreparedPackFile } from "@/lib/demo/preparedPack";
import { checkPack, packIsEmpty } from "@/lib/engine/packCheck";
import type { PackBuild } from "@/lib/engine/packInput";
import type { Job } from "@/lib/engine/types";
import type { PackData } from "../packText";

// CR-32: what the demo's pack block shows for the ad on screen, in plain code. The request is the page's own for the ticks as they are NOW; the prepared
// pack goes through the same checks as an answer of the AI before any of it is shown. Advice for a requirement that is not a missing must-have (the visitor
// ticks and unticks) is simply not shown. Nothing here asks anything of anybody.

export type DemoPackState = { kind: "none" } | { kind: "shown"; data: PackData };

export function demoPack(prepared: PreparedPackFile | null, job: Job, input: PackBuild): DemoPackState {
  if (prepared === null || input.kind !== "ready") return { kind: "none" };
  const entry = prepared.ads.find((a) => sameAd(a, job));
  if (!entry) return { kind: "none" };
  const gaps = entry.pack.gaps.flatMap((g) => {
    const requirement = input.request.requirements.find((r) => r.text === g.requirement && r.importance === "must" && (r.result === "missing" || r.result === "partly"));
    return requirement ? [{ ...g, requirement: requirement.id }] : [];
  });
  const questions = entry.pack.questions.map((q) => ({ ...q, requirement: q.requirement === null ? null : (input.request.requirements.find((r) => r.text === q.requirement)?.id ?? null) }));
  const checked = checkPack({ ...entry.pack, questions, gaps }, input.request, skills);
  if (packIsEmpty(checked.pack)) return { kind: "none" };
  return { kind: "shown", data: { pack: checked.pack, dropped: checked.dropped, request: input.request, leftOut: input.leftOut } };
}
