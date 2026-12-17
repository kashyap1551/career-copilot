import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ACCESS_NOTE } from "@/lib/ai/accessMessages";
import { ACCESS_CONTACT_ADDRESS, ACCESS_CONTACT_HREF } from "@/lib/shell/feedback";

// CR-126 bug 2 (docs/rounds/CR-126.md): under every access-code box the approved sentence (CR-123, L61) shows with its address as a mailto link. The words do not change: the sentence is read as plain text
// letter for letter, and the link is only around the address.
const CODE_NOTE = "Needs an access code. Ask for one at contact@chinmaykashyap.com."; // CR-127: reworded (L62)

const asked = vi.hoisted(() => ({ source: "cv" as string }));
vi.mock("@/app/accessFetch", () => ({
  getAccessUi: () => ({ source: asked.source, message: null }),
  readAccessCode: () => null,
  subscribeAccess: () => () => {},
  submitTypedCode: () => false,
  forgetTypedCode: () => {},
}));
const plain = (html: string) => html.replace(/<[^>]*>/g, "").replace(/&#x27;/g, "'");

describe("CR-126: the access-code sentence is a mailto link", () => {
  it("A1: the sentence and the address are the approved ones; the link is mailto: to that address", () => {
    expect(ACCESS_NOTE).toBe(CODE_NOTE);
    expect(ACCESS_CONTACT_ADDRESS).toBe("contact@chinmaykashyap.com");
    expect(ACCESS_CONTACT_HREF).toBe("mailto:contact@chinmaykashyap.com");
  });
  it("A2: in each of the five boxes the plain text is the sentence, once, and the address is one mailto link around the address only", async () => {
    const { default: AccessBox } = await import("@/app/AccessBox");
    for (const source of ["cv", "ad", "check", "bullets", "pack"] as const) {
      asked.source = source;
      const html = renderToStaticMarkup(createElement(AccessBox, { source }));
      expect(plain(html).split(CODE_NOTE), source).toHaveLength(2);
      const links = [...html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)];
      expect(links.map((m) => [m[1], m[2]]), source).toEqual([[ACCESS_CONTACT_HREF, ACCESS_CONTACT_ADDRESS]]);
      expect(html.indexOf("<a "), source).toBeGreaterThan(html.indexOf('type="password"'));
    }
  });
  it("A3: only lib/shell/feedback.ts types 'mailto:' (the footer rule of FB3 stays)", () => {
    expect(readFileSync("app/AccessBox.tsx", "utf8")).not.toContain("mailto:");
    expect(readFileSync("lib/ai/accessMessages.ts", "utf8")).not.toContain("mailto:");
  });
});
