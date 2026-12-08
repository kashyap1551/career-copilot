import { removeContactDetails } from "../cv/redact";
import { logicalLines, type LogicalLines } from "./logicalLines";

// CR-44: the CV text the way the app sends it: contact details removed first (lib/cv/redact.ts), then the logical lines. Keys and prompts both use these ids.
// `byWidth: false` gives the lines of CR-44, whose answer keys (the Day 0 test) cite them; the app and CV-1 use the default (CR-45).
export const cvLogicalLines = (text: string, options: { byWidth?: boolean } = {}): LogicalLines => logicalLines(removeContactDetails(text), options);
