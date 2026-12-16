// CR-89: every sentence of the CV file check. Approved by the REVIEWER (an AI, not the owner) on 2026-12-15 (CR-103, docs/SWITCH-ON-WORDS.md, S27 to S89): docs/ats/WORDS-TO-APPROVE.md (a test keeps the two together). Pure.

import type { CheckId, Status } from "./types";

export const ATS_TITLE = "CV file check";
export const ATS_INTRO = "Choose your CV as a PDF. Code reads it much as application software does, and shows you what comes out. No AI is used.";
export const ATS_LIMITS = "This is one common way of reading a PDF. Another product may read it a little differently, and passing does not promise anything about an application.";
export const ATS_PRIVATE = "The file is read in your browser. It is not sent anywhere and not saved.";
export const ATS_CHOOSE = "Choose PDF";
export const ATS_NO_FILE = "No file chosen";
export const ATS_READING = "Reading the file…";
export const ATS_CHECKS_TITLE = "The checks";
export const ATS_SEES_TITLE = "What the software sees";
export const ATS_SEES_NOTE = "The text of your file, in the order it is read.";
export const ATS_SEES_NOTHING = "No text came out of this file.";
export const ATS_FIX = "What to do";

export const ATS_STATUS: Record<Status, string> = { pass: "Passed", look: "Look at this", problem: "Problem", skipped: "Not checked" };
export const ATS_CHECK_TITLE: Record<CheckId, string> = {
  text: "Real text, not a picture",
  name: "Your name",
  headings: "Section headings",
  contact: "Contact details",
  order: "Reading order",
  fonts: "Fonts",
  links: "Links",
};

export const ATS_COUNTS = (passed: number, look: number, problems: number): string => `${passed} passed · ${look} to look at · ${problems === 1 ? "1 problem" : `${problems} problems`}`;

export const NOT_A_PDF = "This is not a PDF file. Choose a file that ends in .pdf.";
export const FILE_TOO_BIG = "This file is too big. The limit is 5 MB.";
export const FILE_TOO_LONG = "This file is too long to check. The limit is 20 pages.";
export const FILE_UNREADABLE = "This file could not be read. It may be damaged or protected by a password.";

export const NOT_CHECKED = "Not checked: there is no text to read.";

export const TEXT_OK = "Every page with something on it has text the software can read.";
export const TEXT_NONE = "No text came out of this file. It may be a scan, a photo of a page, or letters saved as shapes.";
export const TEXT_SOME = (pages: number[]): string => `No text came out of ${pages.length === 1 ? "page" : "pages"} ${pages.join(", ")}. It may be a picture of a page.`;
export const TEXT_FIX = "Save the CV as a PDF straight from the program you wrote it in, with “Save as PDF” or “Export”. Do not scan or photograph it.";

export const NAME_OK = (name: string): string => `We took “${name}” to be your name. Check that it is spelt and spaced as you write it.`;
export const NAME_APART = (name: string): string => `Your name comes out with its letters apart: “${name}”.`;
export const NAME_JOINED = (name: string): string => `Your name comes out as one word: “${name}”.`;
export const NAME_ONE_WORD = (name: string): string => `We read only one word as your name: “${name}”. If your name has more, a space was lost.`;
export const NAME_LATE = (name: string): string => `We took “${name}” to be your name, but it comes late in the text, after other lines.`;
export const NAME_NOT_FOUND = "We could not tell which line is your name.";
export const NAME_FIX = "Type your name as normal words at the top of page 1, in a larger size, with no extra space between the letters.";

export const HEADINGS_OK = "Headings for experience, education and skills were found.";
export const HEADINGS_SOME = (missing: string[]): string => `No standard heading was found for ${missing.join(" or ")}.`;
export const HEADINGS_NONE = "No standard heading was found for experience, education or skills.";
export const HEADINGS_APART = (example: string): string => `A heading comes out with its letters apart: “${example}”. Software may not read it as a heading.`;
export const HEADINGS_FIX = "Put each heading on a line of its own, such as “Experience”, “Education” and “Skills”, or in German “Berufserfahrung”, “Ausbildung” and “Kenntnisse”. Do not add space between the letters.";

export const CONTACT_OK = "An email address and a phone number were found.";
export const CONTACT_NO_PHONE = "An email address was found, but no phone number.";
export const CONTACT_NO_EMAIL = "No email address was found in the text.";
export const CONTACT_EMAIL_BEHIND_LINK = "Your email address is only behind a link. The software may see the words of the link and not the address.";
export const CONTACT_FIX = "Write your email address and phone number out as text at the top of page 1, not as an icon or a picture. Start the number with the country code.";

export const ORDER_OK = "The text comes out from top to bottom, and no parts side by side were found.";
export const ORDER_COLUMNS_MIXED = "Parts of your CV stand side by side, and the software read across them: lines from the two sides are mixed.";
export const ORDER_COLUMNS_WHOLE = "Parts of your CV stand side by side. This reading kept each side together, but other software may read straight across.";
export const ORDER_JUMPS = "The order inside the file is not the order on the page: the reading jumps back up.";
export const ORDER_FIX = "Use one column, with no table and no text boxes, so that the page reads from top to bottom.";

export const FONTS_OK = "No Type 3 font and no unreadable letters were found.";
export const FONTS_TYPE3 = "The file uses a Type 3 font. Some software reads the letters of such fonts badly.";
export const FONTS_UNREADABLE = (n: number): string => `${n === 1 ? "1 letter or sign comes" : `${n} letters or signs come`} out as symbols that software cannot read.`;
export const FONTS_FIX = "Use a common font, such as Arial or Calibri, and save the PDF again. Icons can be left out or written as words.";

export const LINKS_OK = "Every web address written in your CV is also a link you can click.";
export const LINKS_NOT_CLICKABLE = "A web address is written but cannot be clicked.";
export const LINKS_BEHIND_WORDS = "A link stands behind other words, and its address is not written. The software may see only the words.";
export const LINKS_NONE = "No web address or web link was found, so there is nothing to check.";
export const LINKS_FIX = "Write each address out in full, and make it a link in your program before you save the PDF.";
