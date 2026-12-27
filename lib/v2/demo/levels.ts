// CR-132 (finding F12): the level of each of the demo's ads, by its title, as the demo itself shows it. The demo's applications board uses these, so the two pages cannot disagree.
import type { LiveReport } from "../live/pipeline";

export const demoLevels = (checks: LiveReport[]): Record<string, string> => Object.fromEntries(checks.map((c) => [c.title ?? "", c.verdict.level]));
