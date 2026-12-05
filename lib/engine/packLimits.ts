// CR-32 (docs/PLAN-INTERVIEW-PACK.md sections 2 and 5): the caps of one interview pack and the counts of what may be shown. Pure constants.

export const PACK_MAX_REQUIREMENTS = 12;
export const PACK_MAX_LINES = 30;
export const PACK_MAX_REQUIREMENT_CHARS = 300;
export const PACK_MAX_LINE_CHARS = 200;
// "title and company, 200 characters": 150 and 50.
export const PACK_MAX_TITLE_CHARS = 150;
export const PACK_MAX_COMPANY_CHARS = 50;

export const PACK_COUNTS = { questionsMin: 8, questionsMax: 10, pointsMax: 3, gapsMax: 8, ask: 3, whyMin: 3, whyMax: 5 } as const;
