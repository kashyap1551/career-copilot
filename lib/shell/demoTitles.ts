import type { Metadata } from "next";
import { DEMO_BOARD_NOTE } from "@/lib/demo/messages";
import { BOARD_TITLE } from "@/lib/shell/boardWording";
import { SITE_NAME, withShare } from "@/lib/shell/share";
import { DEMO2_PREPARED, DEMO2_TITLE } from "@/lib/v2/demo/wording";

// CR-80: the tab title and the chat preview of the demo say what the demo is (CR-79 found the home page's words there). No new sentence: the title is the page's own heading and the site's name; the description
// is the first sentence of the text under that heading, cut from the page's own constant at its first full stop. Tests: tests/demoTitles.test.ts, e2e V2L-44.

export const firstSentence = (text: string): string => {
  const stop = text.indexOf(". ");
  return stop === -1 ? text : text.slice(0, stop + 1);
};

const titled = (heading: string) => `${heading} · ${SITE_NAME}`;

export const demoPage = (): Metadata => withShare({ title: titled(DEMO2_TITLE), description: firstSentence(DEMO2_PREPARED) });
export const demoBoardPage = (): Metadata => withShare({ title: titled(BOARD_TITLE), description: firstSentence(DEMO_BOARD_NOTE) });
