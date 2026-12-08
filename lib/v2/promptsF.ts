import { createHash } from "node:crypto";
import { AD_INSTRUCTIONS_E, CV_INSTRUCTIONS_E, MATCH_INSTRUCTIONS_E, matchPromptE, type MatchRequirementE } from "./promptsE";

// CR-53 part B: the prompts of SET-2 after the reviewer's one rule for "partly" against "missing" (docs/DECISIONS.md, CR-53). The texts of lib/v2/prompts.ts (hash fddb66ae19), lib/v2/promptsB.ts (005a88c15d) and
// lib/v2/promptsE.ts (6d8412d24b) are NOT edited. The CV text and the ad text are CR-52's (one change at a time); the matching text is CR-52's with the old wording of "partly" and "missing" replaced:
//  - in the status list: the two lines for partly and missing point to the rules of each type;
//  - Day 0B's two bullets (a skill is never cant_tell; what partly is) are replaced by the rule for experience, tool, education and quality, and the line "a word in a skills list is never evidence on its own".
// Language and logistics are decided by code (CR-50, CR-52) and a quality is set to "can't tell" by code (CR-53 part C): the model is still asked for the lines that hint at a quality.
// The wording is an instruction to the AI, not a sentence a person reads; it is new text, so DRAFT until the owner approves it (docs/v2/DRAFT-SENTENCES.md). The examples are made up.

const swap = (text: string, from: string, to: string): string => {
  if (!text.includes(from)) throw new Error("the earlier prompt changed: the anchor text is gone");
  return text.replace(from, to);
};

const PARTLY_OLD = "- partly: a CV line shows part of it, or something close but not the same.";
const MISSING_OLD = "- missing: the requirement is something a CV would show, and no CV line shows it.";
const PARTLY_NEW = "- partly: a CV line shows the same kind of thing at a smaller scale or in another domain (the rules for each type are below).";
const MISSING_NEW = "- missing: no CV line shows it (the rules for each type are below).";

const B_OLD = `- A skill, tool, degree, language or kind of experience is never cant_tell: a CV would show it. If no line shows it, the status is missing. cant_tell is only for what no CV can show (a trait, an attitude, a promise) or what is too vague to judge.
- partly is for a line that shows something related but smaller: the same field but a different tool, fewer years, a lower language level, a course instead of a job, an internship instead of a full role. If a line shows nothing related, the status is missing.`;

const RULE_NEW = `- Judge by the type shown in front of each requirement:
  - Experience: met if a line shows the same work at about the level asked; partly if the same kind of work at a smaller scale or in another domain is shown by a project or job line; missing if no line shows work of that kind. Building a tool for a job is not doing that job, and an integration is not a partnership.
  - Tool: met if a line shows the tool itself used in real work (when the requirement says "or comparable", a comparable tool used in real work is met too); partly if a line shows another tool of the same kind (a CRM for a CRM, a BI tool for a BI tool) used in real work; missing if no tool of that kind is shown, or the tool is only a word in a skills list.
  - Education: met if a line shows a degree in the field, or in a field the requirement names as related (pursuing counts only when the requirement says pursuing); partly only when the requirement itself accepts something close; missing if the degree is in an unrelated field.
  - Language: judge by what the CV states; if no line shows the language, it is missing.
  - Quality (a trait, an attitude, a promise): the status is cant_tell; for a quality only, give the lines that hint at it, if any (the rule that lines is empty for cant_tell does not apply to a quality). Plain code sets the status of a quality, and the lines you give are only shown as hints.
- A word in a skills list is never evidence on its own.
- A skill, tool, degree, language or kind of experience is never cant_tell: a CV would show it. If no line shows it, the status is missing. cant_tell is only for what no CV can show or what is too vague to judge.`;

export const CV_INSTRUCTIONS_F = CV_INSTRUCTIONS_E;
export const AD_INSTRUCTIONS_F = AD_INSTRUCTIONS_E;
// CR-54 part B, two fixes before SET-2 ran on this text: (1) the rule "A skill listed in a skills line is shown by that line" is removed (it contradicts the rule that a word in a skills list is never
// evidence on its own, and the Tool rule); (2) the built-in example no longer makes fluent French at B1 "partly" (languages are decided by code): it shows experience at a smaller scale as partly.
const SKILLS_LINE_RULE_OLD = "- Use only what the CV lines say. A skill listed in a skills line is shown by that line.";
const SKILLS_LINE_RULE_NEW = "- Use only what the CV lines say.";
const EXAMPLE_OLD = `Requirements: "R1: [must, tool] strong Excel", "R2: [must, language] fluent French", "R3: [nice, tool] SAP"
CV lines: "L1: Tom Sample, data clerk", "L2: Kept stock sheets in Excel and checked totals", "L3: Languages: English (native), French (B1)"
Result: [{R1, met, [L2], "Excel and checked totals", "Excel is used for stock sheets."}, {R2, partly, [L3], "French (B1)", "French is at B1, not fluent."}, {R3, missing, [], null, "No line names SAP."}]`;
const EXAMPLE_NEW = `Requirements: "R1: [must, tool] strong Excel", "R2: [must, experience] led a team of ten", "R3: [nice, tool] SAP"
CV lines: "L1: Tom Sample, data clerk", "L2: Kept stock sheets in Excel and checked totals", "L3: Led a team of three interns at Sample Foods"
Result: [{R1, met, [L2], "Excel and checked totals", "Excel is used for stock sheets."}, {R2, partly, [L3], "Led a team of three interns", "The same work at a smaller scale: three people, not ten."}, {R3, missing, [], null, "No line names SAP."}]`;

export const MATCH_INSTRUCTIONS_F = swap(swap(swap(swap(swap(MATCH_INSTRUCTIONS_E, PARTLY_OLD, PARTLY_NEW), MISSING_OLD, MISSING_NEW), B_OLD, RULE_NEW), SKILLS_LINE_RULE_OLD, SKILLS_LINE_RULE_NEW), EXAMPLE_OLD, EXAMPLE_NEW);

export const instructionsHashF = (): string => createHash("sha256").update(CV_INSTRUCTIONS_F + "\n---\n" + AD_INSTRUCTIONS_F + "\n---\n" + MATCH_INSTRUCTIONS_F).digest("hex").slice(0, 10);

// the matching prompt of CR-52: a quality row is shown (the model gives its hints), a logistics row is not
export type MatchRequirementF = MatchRequirementE;
export const matchPromptF = (reqs: MatchRequirementF[], lines: Parameters<typeof matchPromptE>[1]) => matchPromptE(reqs, lines);
