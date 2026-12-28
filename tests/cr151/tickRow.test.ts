// CR-151: found on the side-by-side pictures. Since CR-138 a tick row may wrap (for large text); a sentence written bare beside its box is then as wide as it likes and drops under the box at any size.
// The sentence stands in a span of class "tick-text", which stays beside the box while there is room for it.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("CR-151: a consent sentence stays beside its box", () => {
  it.each([
    ["app/v2/AfterCheck.tsx", "LIVE_TICK"],
    ["app/v2/V2Live.tsx", "L.LIVE_TICK"],
    ["app/v2/V2Flow.tsx", "CV_TICK"],
    ["app/CvBox.tsx", "CV_TICK"],
    ["app/v2/market/MarketView.tsx", "LIVE_TICK"],
  ])("%s", (file, sentence) => {
    const source = readFileSync(file, "utf8");
    expect(source).toContain(`<span className="tick-text">{${sentence}}</span>`);
  });
});
