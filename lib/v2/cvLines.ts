import { removeContactDetails } from "../cv/redact";
import { logicalLines, type LogicalLines } from "./logicalLines";

// CR-44: the CV text the way the app sends it: contact details removed first (lib/cv/redact.ts), then the logical lines. Keys and prompts both use these ids.
export const cvLogicalLines = (text: string): LogicalLines => logicalLines(removeContactDetails(text));
