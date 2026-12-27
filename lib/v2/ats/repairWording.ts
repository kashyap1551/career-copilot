// CR-133 (part 6): the way in to the CV file check, what to repair first and what got better. DRAFT: the owner has not seen these words (docs/WORDS-TO-APPROVE-1227.md, N23 to N36).
// The menu names are those of the makers' own help pages, read on 27 Dec 2026 (sources in docs/rounds/CR-133.md); they can differ between versions.

import type { CheckId } from "./types";

export const HERO_FILE_LINE = "CV file check needs no code and no AI. Your PDF is read in your browser and is not sent anywhere.";

export const REPAIR_FIRST = "Repair this first";
export const REPAIR_NONE = "None of these checks found anything to repair.";
export const REPAIR_APP_TITLE = "In Word, Google Docs or Canva";
export const REPAIR_STEPS: Partial<Record<CheckId, string[]>> = {
  order: [
    "Word: Layout, then Columns, and choose one column. Move text out of tables and text boxes.",
    "Google Docs: Format, then Columns, and choose one column. Move text out of tables.",
    "Canva: choose a one-column design, or move the side column under the main one.",
  ],
  fonts: ["Select all the text and pick a plain, common font. Write icons as words."],
};
export const SAVE_AGAIN_TITLE = "Then save it as a PDF again";
export const SAVE_AGAIN = [
  "Word: File, then Save As or Export, and choose PDF.",
  "Google Docs: File, then Download, and choose PDF.",
  "Canva: Share, then Download, choose PDF Standard and leave “Flatten PDF” off.",
];
export const AGAIN_BUTTON = "Check the repaired PDF";

export const COMPARED = (file: string) => `Compared with ${file}, the file you checked before`;
export const BETTER = (names: string) => `Better now: ${names}.`;
export const WORSE = (names: string) => `Worse now: ${names}.`;
export const LEFT = (names: string) => `Still to repair or look at: ${names}.`;
export const SAME = "Nothing changed in these checks.";
