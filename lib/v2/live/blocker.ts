import { blockerKinds, type Judged } from "../verdict";
import { LIVE_BLOCKER_BOTH, LIVE_BLOCKER_LANGUAGE, LIVE_BLOCKER_LOGISTICS } from "./wording";

// CR-106: the sentence under the counts when a must-have language or logistics requirement is missing: it names only the kind that really is. Null when neither is. Pure code.
export const liveBlocker = (kinds: { language: boolean; logistics: boolean }): string | null =>
  kinds.language && kinds.logistics ? LIVE_BLOCKER_BOTH : kinds.language ? LIVE_BLOCKER_LANGUAGE : kinds.logistics ? LIVE_BLOCKER_LOGISTICS : null;

// the sentence for a list of judged requirements, counted by the verdict's own test
export const blockerSentence = (items: Judged[]): string | null => liveBlocker(blockerKinds(items));
