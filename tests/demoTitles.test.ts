import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEMO_BOARD_NOTE } from "@/lib/demo/messages";
import { demoBoardPage, demoPage, firstSentence } from "@/lib/shell/demoTitles";
import { DEMO2_PREPARED, DEMO2_TITLE } from "@/lib/v2/demo/wording";

// CR-80: the demo's tab and chat preview say what the demo is. Written BEFORE the code. By hand: no new sentence. The title is the page's own heading and " · Career Co-pilot"; the description is the first
// sentence of the text under that heading, cut at its first full stop. The demo: "Ten job ads, already checked" and "These results were prepared in advance and are part of this page." The board: "Applications" and
// "Invented statuses, dates and notes for the demo's ten ads." (its note goes on: "Nothing here is saved or sent.", which is the second sentence and stays out).

describe("CR-80: the demo's own title and description", () => {
  it("DT1: firstSentence cuts at the first full stop and keeps it", () => {
    expect(firstSentence("One. Two. Three.")).toBe("One.");
    expect(firstSentence("Only one.")).toBe("Only one.");
    expect(firstSentence("No full stop")).toBe("No full stop");
  });
  it("DT2: the demo and its board, by hand", () => {
    expect(demoPage()).toMatchObject({ title: "Ten job ads, already checked · Career Co-pilot", description: "These results were prepared in advance and are part of this page." });
    expect(demoBoardPage()).toMatchObject({ title: "Applications · Career Co-pilot", description: "Invented statuses, dates and notes for the demo's ten ads." });
  });
  it("DT3: the words come from the page's own constants, so no sentence is new", () => {
    expect(DEMO2_PREPARED.startsWith(demoPage().description as string)).toBe(true);
    expect((demoPage().title as string).startsWith(DEMO2_TITLE)).toBe(true);
    expect(DEMO_BOARD_NOTE.startsWith(demoBoardPage().description as string)).toBe(true);
  });
  it("DT4: the demo's pages for the switched-on site use them, with the sharing tags", () => {
    const code = (path: string) => readFileSync(path, "utf8").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
    expect(code("app/demo/v2/page.tsx")).toContain("demoPage()");
    expect(code("app/demo/applications/v2/page.tsx")).toContain("demoBoardPage()");
    expect(demoPage().openGraph).toMatchObject({ title: demoPage().title, description: demoPage().description });
  });
});
