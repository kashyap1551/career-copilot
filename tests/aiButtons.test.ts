import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// ST-7a: every button that sends text to the AI looks the same primary way. There are four: "Send for reading" (CV), "Read this ad" and "Read it
// again with the AI" (ad), and the check button. Read from the source, because "Read it again" appears only for an older saved ad.

const read = (f: string) => readFileSync(f, "utf8");
// The <button ...> opening tag that holds `marker`, and the text up to its closing tag.
function button(src: string, marker: string): string {
  const all = src.match(/<button\b[\s\S]*?<\/button>/g) ?? [];
  const hit = all.filter((b) => b.includes(marker));
  expect(hit, marker).toHaveLength(1);
  return hit[0];
}

describe("ST-7a: the buttons that send to the AI", () => {
  it("AB1: all four are primary", () => {
    const page = read("app/page.tsx");
    for (const [src, marker] of [[read("app/CvBox.tsx"), "onClick={send}"], [page, "onClick={readAd}"], [page, "Read it again with the AI"], [read("app/CheckBox.tsx"), "onClick={onCheck}"]]) {
      expect(button(src, marker), marker).toContain('className="btn btn-primary"');
    }
  });
});
