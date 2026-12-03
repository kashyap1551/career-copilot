import { STEP_AD, STEP_CV, STEP_PROFILE, STEP_REPORT } from "@/lib/shell/wording";
import type { Step } from "./shell";

// ST-8: the four steps under the title. The one the person is on is marked. A step is a link to its section once that section is on the page; the
// profile and the report are not there at the start, so until then their names are plain text.
export default function ProgressStrip({ current, hasProfile, hasReport }: { current: Step; hasProfile: boolean; hasReport: boolean }) {
  const mark = (step: Step) => (current === step ? ("step" as const) : undefined);
  return (
    <ol className="steps">
      <li aria-current={mark("cv")}>
        <a href="#cv">{STEP_CV}</a>
      </li>
      <li aria-current={mark("profile")}>{hasProfile ? <a href="#profile">{STEP_PROFILE}</a> : <span>{STEP_PROFILE}</span>}</li>
      <li aria-current={mark("ad")}>
        <a href="#job-ad">{STEP_AD}</a>
      </li>
      <li aria-current={mark("report")}>{hasReport ? <a href="#report">{STEP_REPORT}</a> : <span>{STEP_REPORT}</span>}</li>
    </ol>
  );
}
