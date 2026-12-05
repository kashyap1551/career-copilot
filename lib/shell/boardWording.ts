import { NOTE_MAX, type Status } from "../saved/applications";

// CR-36: the words of the applications board and the LinkedIn link, in one place. Pure text. DRAFT for the reviewer (docs/CR-36-CHANGED-SENTENCES.md),
// except the sentences the CR-36 prompt gave: the five statuses, "Download as CSV", DELETE_AD_QUESTION, the CSV column names, the link's words,
// LINKEDIN_SHORT and LINKEDIN_DEMO. The privacy claims are in lib/privacy/messages.ts.

// ---- the link beside the other page links, and the page ------------------------------------------------------------------------------------------
export const LINK_APPLICATIONS = "Applications";
export const BOARD_TITLE = "Applications";
export const BOARD_DESCRIPTION = "Your saved ads with their status, next-step date and note, kept in this browser.";
export const BOARD_INTRO = "One row for each ad you saved. The status, date and note are kept in this browser only.";
export const BOARD_EMPTY = "No saved ads yet. Save an ad on the main page and it appears here.";

// ---- the filters ---------------------------------------------------------------------------------------------------------------------------------
export const STATUS_WORDS: Record<Status, string> = { "to-apply": "To apply", applied: "Applied", interview: "Interview", offer: "Offer", closed: "Closed" };
export const FILTER_ALL = "All";
export const FILTER_LABEL = "Filter by status";
export const filterWords = (label: string, count: number) => `${label} (${count})`;
export const FILTER_NONE = "No ad has this status.";

// ---- a row ---------------------------------------------------------------------------------------------------------------------------------------
export const FIT_NOT_SHOWN = "Fit: not shown";
export const savedOn = (date: string) => `Saved on ${date}`;
export const LABEL_STATUS = "Status";
export const LABEL_NEXT_STEP = "Next step";
export const LABEL_NOTE = "Note";
export const noteCount = (length: number) => `${length} of ${NOTE_MAX} characters`;
export const ROW_SAVE = "Save";
export const ROW_DELETE = "Delete";
export const DELETE_AD_QUESTION = "Delete this saved ad with its status, date and note?"; // the reviewer's words
export const DELETE_AD_YES = "Yes, delete it";
export const DELETE_AD_CANCEL = "Cancel";

// ---- the profile the fit uses --------------------------------------------------------------------------------------------------------------------
export const BOARD_NO_PROFILE = "No profile is saved on this device, so no fit level is shown. Save your profile on the main page to see it here.";
export const BOARD_PROFILE_USED = "The fit levels use your saved profile.";
export const BOARD_USE_PROFILE = "Use this profile";

// ---- the file ------------------------------------------------------------------------------------------------------------------------------------
export const DOWNLOAD_CSV = "Download as CSV";
export const CSV_FILE_NAME = "applications.csv";
export const CSV_COLUMNS = ["title", "company", "fit", "saved on", "status", "next step date", "note"]; // the reviewer's words

// ---- the LinkedIn link ---------------------------------------------------------------------------------------------------------------------------
export const linkedInWords = (company: string) => `People at ${company} on LinkedIn`;
export const LINKEDIN_SHORT = "Opens LinkedIn's people search in a new tab; LinkedIn sees the company name.";
export const LINKEDIN_DEMO = "In the live app this opens LinkedIn's people search for the company. It is off in the demo, which sends nothing.";
