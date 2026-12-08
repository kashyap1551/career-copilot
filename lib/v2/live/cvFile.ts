import type { FileLimit } from "../../cv/fileToText";
import { cvLogicalLines } from "../cvLines";
import { V2_MAX_CV_CHARS } from "./config";
import { LIVE_CV_FILE_TOO_LONG, LIVE_CV_TOO_LONG } from "./wording";

// CR-62 C: version 2's limit for a CV FILE, counted exactly as the page counts the box: the sum of the lines it would send (contact details removed, wrapped lines joined). Used by app/v2/V2Live.tsx.
// A text far beyond the limit (six times it) is not counted: removing contact details from a very long run of text can take seconds. Pure: no network, no storage.

export const lineChars = (lines: string[]): number => lines.reduce((n, l) => n + l.length, 0);

export const V2_CV_FILE_LIMIT: FileLimit = {
  rawChars: 6 * V2_MAX_CV_CHARS,
  check: (text) => {
    const chars = lineChars(cvLogicalLines(text).lines.map((l) => l.text));
    return chars > V2_MAX_CV_CHARS ? LIVE_CV_TOO_LONG(chars) : null;
  },
  uncounted: LIVE_CV_FILE_TOO_LONG,
};
