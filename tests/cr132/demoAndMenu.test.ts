// CR-132 (part 5), written before the changes. Findings F12 (the demo's board rated the same ten ads with version 1's engine), F13 (a menu entry that can only be empty), F35, F45, F46, F48,
// F50 and F34 (security headers). The board's levels must be the demo's own, ad for ad.
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const at = { path: "/" };
vi.mock("next/navigation", () => ({ usePathname: () => at.path }));

import DemoSplit from "@/app/v2/DemoSplit";
import TopBar from "@/app/TopBar";
import DemoLayout from "@/app/demo/layout";
import nextConfig from "@/next.config";
import { DEMO_CV_LINES } from "@/lib/demo/data";
import { DEMO_APPLICATIONS } from "@/lib/demo/applications";
import { demoLevels } from "@/lib/v2/demo/levels";
import { DEMO2_BY_HAND, DEMO2_HAS_AFTER } from "@/lib/v2/demo/helpWording";
import { DEMO_V2_ADS } from "@/lib/v2/demo/data";
import { buildDemoChecks } from "@/lib/v2/demo/results";
import { words } from "../v2live/pageText";

describe("CR-132: the demo", () => {
  it("DM1: the board's level of every ad is the demo's level of that ad", async () => {
    const checks = await buildDemoChecks();
    const levels = demoLevels(checks);
    expect(Object.keys(levels)).toHaveLength(10);
    for (const c of checks) expect(levels[c.title!]).toBe(c.verdict.level);
    for (const title of Object.keys(DEMO_APPLICATIONS)) expect(levels[title], title).toBeDefined();
  });
  it("DM2: it says a person wrote the readings, shows the ad's own text, marks the ads with advice", async () => {
    const checks = await buildDemoChecks();
    const page = createElement(DemoSplit, { checks, cv: DEMO_CV_LINES, ads: DEMO_V2_ADS.map((a) => a.text), after: checks.map((_, i) => (i === 3 ? ({ plan: { items: [], rejected: 0 }, prep: { items: [], asked: 0, dropped: 0, rejected: 0 } } as never) : null)) });
    const text = words(page);
    expect(text).toContain(DEMO2_BY_HAND);
    expect(renderToStaticMarkup(page)).toContain("The job ad");
    expect(text).toContain("SQL for everyday data work.");
    expect(text.split("\n").filter((l) => l === DEMO2_HAS_AFTER)).toHaveLength(1);
  });
});

describe("CR-132 F50: the demo carries the product's name", () => {
  it("DM3: in the banner every demo page has", () => {
    expect(words(createElement(DemoLayout as (props: object) => ReactNode, {}))).toContain("Career Co-pilot");
  });
});

describe("CR-132: the menu", () => {
  const menu = (v2: boolean, path = "/") => ((at.path = path), renderToStaticMarkup(createElement(TopBar, { v2 })));
  it("MN1: with version 2 on there is no 'Applications' (nothing can be saved into it); with it off there is", () => {
    expect(menu(true)).not.toContain('href="/applications"');
    expect(menu(false)).toContain('href="/applications"');
    expect(menu(true, "/applications")).not.toContain('href="/applications"');
  });
});

describe("CR-132 F34: security headers", () => {
  it("HD1: every path sends a content policy, no framing, no sniffing and a referrer rule", async () => {
    const rules = await nextConfig.headers!();
    expect(rules).toHaveLength(1);
    expect(rules[0].source).toBe("/(.*)");
    const h = Object.fromEntries(rules[0].headers.map((x) => [x.key, x.value]));
    expect(h["X-Frame-Options"]).toBe("DENY");
    expect(h["X-Content-Type-Options"]).toBe("nosniff");
    expect(h["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    const csp = h["Content-Security-Policy"];
    for (const part of ["default-src 'self'", "object-src 'none'", "base-uri 'self'", "frame-ancestors 'none'", "connect-src 'self'"]) expect(csp).toContain(part);
    expect(csp).not.toMatch(/https?:/); // nothing outside this site
    expect(nextConfig.poweredByHeader).toBe(false);
  });
});
