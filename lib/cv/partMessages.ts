// EC-7: the words about reading a long CV in parts. All of it approved by the owner on 2026-12-04 (CR-11; listed in docs/PLAN-EVERY-CV.md, EC-7).
// Pure text.
import { MAX_PARTS } from "./parts";

// While a CV of more than one part is being read.
export const partProgress = (part: number, total: number) => `Reading part ${part} of ${total}... A long CV is read in parts, so this can take a minute or more.`;

// When the reading ended before the last part: which lines were not read.
export const notReadMessage = (part: number, total: number, from: number, to: number) =>
  `Only part of your CV was read: ${from === to ? `line ${from} was` : `lines ${from} to ${to} were`} not read (reading stopped at part ${part} of ${total}). The skills shown come only from the lines before them. Nothing is tried again by itself. To read the whole CV again, wait a minute, then press 'Send for reading'.`;

// Before anything is sent, when the CV would need more parts than the most that are read (EC-7c).
export const tooManyPartsMessage = (needed: number) =>
  `This CV is too long to read in one go: it would need ${needed} parts, and the most is ${MAX_PARTS}. Nothing was sent. Shorten it and press 'Send for reading' again.`;

const numberList = (n: number[]) => (n.length === 1 ? `line ${n[0]}` : `lines ${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`);

// Under the confirm box: lines that look like lists of skills and gave none.
export const uncitedIntro = (numbers: number[]) =>
  `${numbers.length === 1 ? "This line looks like a list of skills, but no skill was taken from it" : "These lines look like lists of skills, but no skill was taken from them"}: ${numberList(numbers)}.`;

// "normally": the same settings are used each time, but the AI service does not promise the same answer.
export const UNCITED_HOW =
  "Reading the same text again normally gives the same result. To get skills from these lines, paste only them into the CV box and press 'Send for reading'. That new reading holds only what it finds in the pasted lines, and it replaces the reading on this page.";
