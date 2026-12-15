import { describe, expect, it } from "vitest";
import { askableAds, pickSet, QUOTAS, SET_SIZE, sheetHtml, TYPE_CHOICES, type ReadAd } from "@/scripts/market/typeSetMain";

// CR-102: the new test set and its label sheet. Pure. Invented readings: three ads. The sheet is made from the ads' words, so a test never opens a real one.

const req = (group: string, type: string, summary: string) => ({ group, type, summary, quote: `INVENTEDWORDS ${summary}` });
const ADS: ReadAd[] = [
  { id: "a1", requirements: [req("must", "tool", "SQL"), req("task", "tool", "A task"), req("must", "quality", "Careful"), req("nice", "language", "French"), req("must", "tool", "Excel")] },
  { id: "a2", requirements: [req("must", "tool", "Python"), req("nice", "education", "Degree"), req("must", "logistics", "Berlin")] },
  { id: "a3", requirements: [req("must", "experience", "Bookkeeping"), req("must", "tool", "SQL")] },
];

describe("CR-102 S: the lines of the new set", () => {
  it("S1: the quotas add up to the 40 lines of the round", () => {
    expect(SET_SIZE).toBe(40);
    expect(Object.values(QUOTAS).reduce((a, b) => a + b, 0)).toBe(40);
  });
  it("S2: a task is never picked, keys count every requirement of the ad (R1, R3 ...), and no line is picked twice", () => {
    const set = pickSet(ADS, 100);
    expect(set.map((i) => i.key)).toEqual(["a1:R1", "a1:R3", "a1:R4", "a1:R5", "a2:R1", "a2:R2", "a2:R3", "a3:R1", "a3:R2"]); // a1:R2 is a task
    expect(new Set(set.map((i) => i.key)).size).toBe(set.length);
  });
  it("S3: a smaller size is kept, every check type is represented before any is repeated, and the order is that of the ads", () => {
    // size 6, by hand: the quotas go tool 7 (round robin over ads: a1:R1, a2:R1, a3:R2, then a1:R5), experience 6 (a3:R1), education 5 (a2:R2) = 6 lines in all
    const set = pickSet(ADS, 6);
    expect(set).toHaveLength(6);
    expect(set.map((i) => i.key)).toEqual(["a1:R1", "a1:R5", "a2:R1", "a2:R2", "a3:R1", "a3:R2"]);
  });
  it("S4: the same ads give the same set", () => {
    expect(pickSet(ADS, 6)).toEqual(pickSet(ADS, 6));
  });
  it("S5: the lines sent to the AI are every must-have and nice-to-have of the ads, numbered like the keys", () => {
    expect(askableAds(ADS).map((a) => [a.id, a.requirements.map((r) => r.id)])).toEqual([["a1", ["R1", "R3", "R4", "R5"]], ["a2", ["R1", "R2", "R3"]], ["a3", ["R1", "R2"]]]);
  });
});

describe("CR-102 S: the label sheet", () => {
  const html = sheetHtml(pickSet(ADS, 6));
  it("S6: every line has its words and a choice of the six types; the AI is nowhere on it", () => {
    for (const s of ["SQL", "Excel", "Python", "Degree", "Bookkeeping"]) expect(html).toContain(`<strong>${s}</strong>`);
    expect(TYPE_CHOICES.map((c) => c.value)).toEqual(["skill", "years", "degree", "language", "trait", "other"]);
    for (const c of TYPE_CHOICES) expect(html).toContain(`value="${c.value}"`);
    expect(html).toContain("Do this before any AI has seen these lines. There is nothing on this page from an AI.");
    expect(sheetHtml([{ key: "x:R1", ad: "x", type: "SAVEDTYPEMARK", quote: "q", summary: "s" }])).not.toContain("SAVEDTYPEMARK"); // the check's own type of a line is not shown
  });
  it("S7: no outside request: nothing is loaded and nothing is sent from the page", () => {
    for (const bad of ["http://", "https://", "src=", "href=", "<link", "fetch(", "XMLHttpRequest", "sendBeacon", "<form", "WebSocket"]) expect(html, bad).not.toContain(bad);
  });
  it("S8: it saves a file with the type, and a skill name only for a skill, and says where to put it", () => {
    expect(html).toContain("cr102-labels.json");
    expect(html).toContain('{ type: s.value, skill: null }');
    expect(html).toContain('{ type: "skill", skill: name }');
    expect(html).toContain("<code>private</code>");
  });
  it("S9: words are escaped, so an ad's markup cannot change the page", () => {
    const evil = sheetHtml([{ key: "x:R1", ad: "x", type: "tool", quote: '<img src=x onerror="a()">', summary: "<b>S</b>" }]);
    expect(evil).not.toContain("<img");
    expect(evil).toContain("&lt;b&gt;S&lt;/b&gt;");
  });
});
