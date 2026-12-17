import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import NotFound from "@/app/not-found";
import { showsTopBar } from "@/app/shell";
import { LABEL_BACK_TO_APP } from "@/lib/privacy/messages";

// CR-123 part 4 (docs/rounds/CR-123.md, bars B1 and B2): no page without a way back to the app.
describe("CR-123 back links", () => {
  it("B1a: the 404 page has the approved link 'Back to the app' to the front page", () => {
    const html = renderToStaticMarkup(createElement(NotFound));
    expect(LABEL_BACK_TO_APP).toBe("Back to the app");
    expect(html).toMatch(/<a\b[^>]*href="\/"[^>]*>Back to the app<\/a>/);
    expect(html).toContain("This page could not be found.");
  });
  it("B1b: the interview prep demo, the Market demo and the Market page each draw the back link (the one component, app/BackLink.tsx)", async () => {
    for (const file of ["app/v2/interview/demo/page.tsx", "app/v2/market/demo/page.tsx", "app/v2/market/MarketView.tsx"]) {
      const text = readFileSync(file, "utf8");
      expect(text, file).toContain('import BackLink from');
      expect(text, file).toContain("<BackLink />");
    }
    const { default: BackLink } = await import("@/app/BackLink");
    const html = renderToStaticMarkup(createElement(BackLink));
    expect(html).toMatch(/^<a\b[^>]*href="\/"[^>]*>Back to the app<\/a>$/);
  });
  it("B2: the top menu is drawn everywhere but under /demo, and the footer is in the root layout", () => {
    for (const path of ["/", "/v2", "/privacy", "/applications", "/plans", "/v2/ats", "/v2/interview/demo", "/v2/market", "/v2/market/demo", "/no-such-page"]) expect(showsTopBar(path), path).toBe(true);
    for (const path of ["/demo", "/demo/applications", "/demo/v2"]) expect(showsTopBar(path), path).toBe(false);
    const layout = readFileSync("app/layout.tsx", "utf8");
    expect(layout).toContain("<SiteFooter />");
    expect(layout).toContain("<TopBar");
  });
});
