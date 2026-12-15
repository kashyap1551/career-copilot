import { describe, expect, it } from "vitest";
import { pickRequirements, sheetHtml } from "@/scripts/market/labelSheetMain";

// CR-87: the sheet the owner labels (bar B2). Invented ads.

const req = (group: string, type: string, n: number) => ({ group, type, quote: `words ${n}`, summary: `thing ${n}`, logistics: null });
const ads = [
  { id: "s2-01", requirements: [req("must", "tool", 1), req("task", "tool", 2), req("must", "quality", 3), req("nice", "language", 4)] },
  { id: "s2-02", requirements: [req("must", "experience", 5), req("must", "logistics", 6), req("must", "education", 7)] },
];

describe("CR-87 S: the label sheet", () => {
  it("S1: only requirements that would get a skill name, taken from each ad in turn, each with a key that names its ad and place", () => {
    expect(pickRequirements(ads, 50).map((r) => r.key)).toEqual(["s2-01:R1", "s2-02:R1", "s2-01:R4", "s2-02:R3"]);
    expect(pickRequirements(ads, 3).map((r) => r.key)).toEqual(["s2-01:R1", "s2-02:R1", "s2-01:R4"]);
  });
  it("S2: the page shows each requirement and every standard name, no model's answer, and an ad's words cannot become code", () => {
    const html = sheetHtml([{ key: "s2-01:R1", type: "tool", quote: "<script>alert(1)</script> SQL", summary: "SQL & more" }], ["SQL", "Excel"]);
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt; SQL");
    expect(html).toContain("SQL &amp; more");
    expect(html.match(/<script>/g)).toHaveLength(1);
    expect(html).toContain('<option value="Excel">');
    expect(html).not.toMatch(/https?:\/\//);
  });
});
