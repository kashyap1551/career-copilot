import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Home from "@/app/page";
import CheckBox from "@/app/CheckBox";
import { skills } from "@/fixtures/skills";
import { buildCheckPlan } from "@/lib/cv/checkPlan";
import { job } from "../support/evidenceFixtures";
import { personW } from "../support/checkWorld";

// CR-62b B.3: every word of a page as it is first drawn, one line for each piece: the text, and each placeholder, aria-label, alt and title. Used for the version 1 home page and its check box.
// The files home-off.txt and check-off.txt were made with this file from a copy of main (fe6a3e3), not from the branch.

const ENTITIES: Record<string, string> = { "&#x27;": "'", "&quot;": '"', "&lt;": "<", "&gt;": ">", "&amp;": "&" };

export function words(node: React.ReactElement): string {
  return renderToStaticMarkup(node)
    .replaceAll("<!-- -->", "")
    .replace(/<[a-z][^>]*>/gi, (tag) => `\n${[...tag.matchAll(/\b(placeholder|aria-label|alt|title)="([^"]*)"/g)].map((m) => `[${m[1]}] ${m[2]}`).join("\n")}\n`)
    .replace(/<[^>]+>/g, "\n")
    .replace(/&#x27;|&quot;|&lt;|&gt;|&amp;/g, (e) => ENTITIES[e])
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n")
    .concat("\n");
}

export const homeText = (): string => words(createElement(Home));

// The check box of version 1 before a check, on the invented world W of tests/support/checkWorld.ts.
export const checkText = (): string =>
  words(createElement(CheckBox, { plan: buildCheckPlan(job(), personW(), skills, null), checked: null, generation: 0, hasProfile: true, onChecked: () => {} }));
