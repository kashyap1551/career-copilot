import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import DemoSplit from "@/app/v2/DemoSplit";
import ResultView from "@/app/v2/ResultView";
import { DEMO_CV_LINES } from "@/lib/demo/data";
import { blockerWhy, blockerWhyOf, levelByCount } from "@/lib/v2/live/blocker";
import { buildDemoChecks } from "@/lib/v2/demo/results";
import { verdict, type Judged } from "@/lib/v2/verdict";

// CR-120 part 1 (docs/rounds/CR-120.md, bars W1 to W7). The expectations are worked out by hand from lib/v2/verdict.ts BEFORE the code:
//   points = 2 for each met must-have + 1 for each partly one; full = 2 x the judged must-haves; the count alone reads Strong at 85%, Good at 65%, Stretch at 40%, else Long shot.
//   A missing must-have of type language or logistics makes the level Long shot whatever the count (the blocker).
// In comments the ads are named only by their title in the demo's own data (invented), never by their words.

const j = (group: Judged["group"], type: Judged["type"], status: Judged["status"]): Judged => ({ group, type, status });
const must = (type: Judged["type"], status: Judged["status"]) => j("must", type, status);
const why = (items: Judged[]) => blockerWhy(verdict(items), items);

describe("CR-120 W1 to W3: the line under the label", () => {
  it("W1a: a missing must-have language, the count alone would be Stretch (4 of 8 half-points = 50%)", () => {
    const items = [must("tool", "met"), must("experience", "met"), must("language", "missing"), must("experience", "missing")];
    expect(verdict(items).level).toBe("Long shot");
    expect(why(items)).toBe("By the count this would be Stretch, but a must-have language is missing, so it is Long shot.");
  });
  it("W1b: a missing must-have logistics requirement, the same count", () => {
    const items = [must("tool", "met"), must("experience", "met"), must("logistics", "missing"), must("experience", "missing")];
    expect(why(items)).toBe("By the count this would be Stretch, but a must-have logistics requirement is missing, so it is Long shot.");
  });
  it("W1c: both kinds missing (6 of 10 half-points = 60%, Stretch)", () => {
    const items = [must("tool", "met"), must("experience", "met"), must("experience", "met"), must("language", "missing"), must("logistics", "missing")];
    expect(why(items)).toBe("By the count this would be Stretch, but a must-have language and a must-have logistics requirement are missing, so it is Long shot.");
  });
  it("W1d: a count that alone would be Good (5 met and 1 missing language: 10 of 12 half-points = 83.3%)", () => {
    const items = [must("tool", "met"), must("tool", "met"), must("tool", "met"), must("tool", "met"), must("tool", "met"), must("language", "missing")];
    expect(why(items)).toBe("By the count this would be Good, but a must-have language is missing, so it is Long shot.");
  });
  it("W2: when the count alone would be Long shot too (2 of 8 half-points = 25%), only the missing kind is named", () => {
    const items = [must("language", "missing"), must("tool", "missing"), must("tool", "missing"), must("experience", "met")];
    expect(why(items)).toBe("A must-have language is missing, so it is Long shot.");
  });
  it("W3a: no blocker: no line", () => {
    expect(why([must("tool", "met"), must("tool", "met"), must("experience", "missing"), must("experience", "missing")])).toBeNull();
  });
  it("W3b: a language that is only partly met is not a blocker: no line", () => {
    expect(why([must("tool", "met"), must("tool", "met"), must("language", "partly"), must("experience", "missing")])).toBeNull();
  });
  it("W3c: a missing language in a nice-to-have is not a blocker: no line", () => {
    expect(why([must("tool", "met"), must("tool", "met"), must("experience", "met"), j("nice", "language", "missing")])).toBeNull();
  });
  it("W3d: not enough to judge (1 must judged of 4): no line, though the language is missing", () => {
    const items = [must("language", "missing"), must("tool", "cant_tell"), must("tool", "cant_tell"), must("experience", "cant_tell")];
    expect(verdict(items).level).toBe("Not enough to judge");
    expect(why(items)).toBeNull();
  });
});

describe("CR-120 W4: the level by the count, in whole half-points", () => {
  it.each([
    [17, 10, "Strong"], // 17 of 20 = 85% exactly
    [16, 10, "Good"], // 80%
    [13, 10, "Good"], // 65% exactly
    [12, 10, "Stretch"], // 60%
    [8, 10, "Stretch"], // 40% exactly
    [7, 10, "Long shot"], // 35%
  ])("%i half-points of %i musts read %s", (points, musts, level) => {
    expect(levelByCount(points, musts)).toBe(level);
  });
});

describe("CR-120 W5 to W7: the demo's ten ads, the views, the rule itself", () => {
  it("W5: only the Management Reporting Lead has the line; BI Engineer has none and stays Stretch; both are 2 of 4 met", async () => {
    const checks = await buildDemoChecks();
    const lines = checks.map((c) => [c.title, blockerWhyOf(c)] as const);
    expect(lines.filter(([, w]) => w !== null).map(([t]) => t)).toEqual(["Management Reporting Lead"]);
    const bi = checks.find((c) => c.title === "BI Engineer")!;
    const lead = checks.find((c) => c.title === "Management Reporting Lead")!;
    expect([bi.verdict.level, bi.verdict.mustMet, bi.verdict.mustTotal]).toEqual(["Stretch", 2, 4]);
    expect([lead.verdict.level, lead.verdict.mustMet, lead.verdict.mustTotal]).toEqual(["Long shot", 2, 4]);
    expect(blockerWhyOf(lead)).toBe("By the count this would be Stretch, but a must-have language is missing, so it is Long shot.");
  });

  it("W6a: in the result, the line is under the label (after the level, before the next card)", async () => {
    const lead = (await buildDemoChecks()).find((c) => c.title === "Management Reporting Lead")!;
    const html = renderToStaticMarkup(createElement(ResultView, { report: lead }));
    const at = (needle: string) => html.indexOf(needle);
    expect(html.match(/data-testid="verdict-why"/g)).toHaveLength(1);
    expect(at('data-testid="verdict-why"')).toBeGreaterThan(at('data-testid="verdict-level"'));
    expect(at('data-testid="verdict-why"')).toBeLessThan(at('data-card="met"'));
    expect(html).toContain("By the count this would be Stretch, but a must-have language is missing, so it is Long shot.");
    const bi = (await buildDemoChecks()).find((c) => c.title === "BI Engineer")!;
    expect(renderToStaticMarkup(createElement(ResultView, { report: bi }))).not.toContain("verdict-why");
  });

  it("W6b: in the demo list, one row has the line, under the pill and the count", async () => {
    const checks = await buildDemoChecks();
    const html = renderToStaticMarkup(createElement(DemoSplit, { checks, cv: DEMO_CV_LINES, ats: null, after: checks.map(() => null) }));
    expect(html.match(/data-testid="demo-row-why"/g)).toHaveLength(1);
    const row = html.split('class="demo-row"').find((r) => r.includes("Management Reporting Lead"))!;
    expect(row.indexOf("demo-row-why")).toBeGreaterThan(row.indexOf("2 of 4 must-haves met"));
  });

  it("W7: the verdict rule and its explanation are what main had when this round began (their hashes, taken before any change)", () => {
    const sha = (f: string) => createHash("sha256").update(readFileSync(f)).digest("hex").slice(0, 16);
    expect(sha("lib/v2/verdict.ts")).toBe("6ecde0b5c8cc351a");
    expect(sha("lib/v2/verdictWhy.ts")).toBe("e3e4ca6dd26a01fc");
  });
});
