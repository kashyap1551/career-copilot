// CR-89: what the CV file check reads out of a PDF, and what it says. Types only.

// one piece of text as the file gives it, in the file's own order. x and y are points from the bottom left of the page; size is the letter height.
export type PdfItem = { str: string; x: number; y: number; width: number; size: number; eol: boolean };

export type PdfPage = {
  width: number;
  items: PdfItem[];
  picture: boolean; // the page paints a picture
  drawing: boolean; // the page draws lines or shapes
  fonts: { name: string; type3: boolean }[];
  links: string[]; // the addresses of the page's clickable boxes
};

export type PdfDoc = { pages: PdfPage[] };

export type CheckId = "text" | "name" | "headings" | "contact" | "order" | "fonts" | "links";
export type Status = "pass" | "look" | "problem" | "skipped";
// said: the result in plain words. found: what was read, shown to the person. fix: what to do, or null when there is nothing to do.
export type Check = { id: CheckId; status: Status; said: string; found: string[]; fix: string | null };

export type AtsReport = { text: string; checks: Check[] };
