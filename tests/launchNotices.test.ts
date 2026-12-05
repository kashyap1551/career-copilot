import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ShortNotice from "@/app/ShortNotice";
import * as words from "@/lib/shell/launchWording";

// CR-31 B: every long notice of the main page is one short line, with today's full text under "Details". The short line keeps the key fact.

const read = (path: string) => readFileSync(path, "utf8");
const count = (s: string) => s.split(/\s+/).filter(Boolean).length;

describe("CR-31 the short lines (approved by the reviewer, CR-32)", () => {
  it("NT1: the exact words", () => {
    expect(words.DETAILS).toBe("Details");
    expect(words.CV_SHORT).toBe("'Send for reading' sends your CV lines to our server and an AI service (Groq); your name and address are not removed.");
    expect(words.AD_SHORT).toBe("'Read this ad' sends the whole ad text, as it is, to our server and an AI service (Groq).");
    expect(words.CHECK_SHORT).toBe("The check sends the ad's requirement lines and your CV lines to our server and an AI service (Groq).");
    expect(words.bulletsShort(5)).toBe("Writing bullets sends ad lines and up to 5 lines of your CV to our server and an AI service (Groq).");
    expect(words.SAVE_SHORT).toBe("Saving keeps it in this browser only, where anyone who uses this browser can see it.");
    expect(words.UNCITED_SHORT).toBe("To get skills from these lines, send only them; that new reading replaces this one.");
    expect(words.HAND_SHORT).toBe("A skill added by hand has no CV line, so it does not count.");
  });

  it("NT2: each is at most 22 words; every line about sending says what leaves and where it goes", () => {
    const all = [words.CV_SHORT, words.AD_SHORT, words.CHECK_SHORT, words.bulletsShort(5), words.SAVE_SHORT, words.UNCITED_SHORT, words.HAND_SHORT];
    for (const line of all) expect(count(line), line).toBeLessThanOrEqual(22);
    for (const line of [words.CV_SHORT, words.AD_SHORT, words.CHECK_SHORT, words.bulletsShort(5)]) {
      expect(line).toContain("sends");
      expect(line).toContain("to our server and an AI service (Groq)");
    }
  });

  it("NT3: the notice is the short line, then a closed 'Details' that holds the full text and is described by the short line", () => {
    const html = renderToStaticMarkup(createElement(ShortNotice, { short: "Short line.", full: "The whole long text." }));
    const m = /^<p id="([^"]+)">Short line\.<\/p><details[^>]*><summary[^>]*aria-describedby="([^"]+)"[^>]*>Details<\/summary><p[^>]*>The whole long text\.<\/p><\/details>$/.exec(html);
    expect(m, html).not.toBeNull();
    expect(m![1]).toBe(m![2]);
    expect(html).not.toMatch(/<details[^>]*\sopen/);
  });

  it("NT4: each of the seven places shows its short line with today's full text under it", () => {
    const places: [string, string, string][] = [
      ["app/CvBox.tsx", "short={CV_SHORT}", "full={CV_INFO_LINE}"],
      ["app/page.tsx", "short={AD_SHORT}", "full={AD_INFO_LINE}"],
      ["app/CheckBox.tsx", "short={CHECK_SHORT}", "full={CHECK_INFO_LINE}"],
      ["app/BulletsView.tsx", "short={bulletsShort(MAX_PAIRS)}", "full={bulletsNotice(MAX_PAIRS)}"],
      ["app/SavedControls.tsx", "short={SAVE_SHORT}", "full={SAVE_NOTICE}"],
      ["app/UncitedLines.tsx", "short={UNCITED_SHORT}", "full={UNCITED_HOW}"],
      ["app/ConfirmBox.tsx", "short={HAND_SHORT}", "full={HAND_NOTE}"],
    ];
    for (const [file, short, full] of places) {
      expect(read(file), file).toContain(short);
      expect(read(file), file).toContain(full);
    }
    expect(read("app/SavedControls.tsx").split("full={SAVE_NOTICE}").length - 1).toBe(2); // beside both save buttons
  });

  it("NT5: the note about a hand-added skill keeps its words", () => {
    expect(words.HAND_NOTE).toBe("A skill added by hand has no CV line, so it does not count. To make it count, add a line about it to your CV text above and press “Send for reading” again.");
  });
});
