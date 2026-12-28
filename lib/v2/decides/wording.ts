// CR-149: the words of "What decides first". DRAFT: nobody has approved them (docs/WORDS-TO-APPROVE-1229.md).

export const DECIDES_TITLE = "What decides first";
export const DECIDES_NOTE = "Conditions in this ad that can decide before anything else is read. Word lists found them on your device, without AI, so read the ad yourself too.";
export const DECIDES_MUST = "The ad asks for this as a must.";
export const DECIDES_UNSAID = "The ad asks for this. It doesn’t say how strict this is.";
// CR-150: the row below counts it as a must-have although the sentence itself doesn't say
export const DECIDES_UNSAID_MUST = "The ad asks for this. It doesn’t say how strict this is; the result below counts it as a must-have.";
export const DECIDES_PERMIT = "The ad asks about this, check it yourself.";
export const DECIDES_CV = "Your CV:";
export const DECIDES_NOT_IN_CV = "Your CV doesn’t say.";
export const DECIDES_PLUS = (quotes: string) => `The ad calls these a plus: ${quotes}.`;
export const DECIDES_MORE = "The ad has more conditions like these than the four shown here.";
export const DECIDES_ONLY_PLUS = "No condition of this kind was found that the ad asks for as more than a plus.";
export const DECIDES_NONE = "No condition of this kind was found in the ad’s words.";
