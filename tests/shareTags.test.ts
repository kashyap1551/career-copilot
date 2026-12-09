import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SHARE_ALT, SHARE_PICTURE, sharing, withShare } from "@/lib/shell/share";

// CR-79 B5: what a chat shows when the link is pasted: the page's title and description, and a picture. Found on the live site: no page had an Open Graph or Twitter tag or a preview picture, and the demo's tab and chat
// preview say the home page's words (its own would be new words, so they are only proposed in the report). Written BEFORE the code. By hand: the helper keeps the title and the description the page already has (no new words) and repeats them for the two sharing standards; the card is the large
// picture one; the picture is a 1200 by 630 JPEG (the size chats show whole) under 300 KB, named in the tags with a description (a page that sets its own openGraph loses the picture of Next\'s file convention: seen in the built pages, so the picture is a plain file in public/); the site's address is the live one the README names.

describe("CR-79: the sharing tags", () => {
  it("SH1: withShare keeps the page's own title and description and repeats them for Open Graph and Twitter, with the picture", () => {
    const picture = { url: "/share.jpg", alt: SHARE_ALT };
    expect(withShare({ title: "Plans", description: "Planned prices. Nothing is for sale." })).toEqual({
      title: "Plans",
      description: "Planned prices. Nothing is for sale.",
      openGraph: { title: "Plans", description: "Planned prices. Nothing is for sale.", type: "website", siteName: "Career Co-pilot", images: [{ ...picture, width: 1200, height: 630 }] },
      twitter: { card: "summary_large_image", title: "Plans", description: "Planned prices. Nothing is for sale.", images: [picture] },
    });
    expect(SHARE_PICTURE).toBe("/share.jpg");
    expect(SHARE_ALT.length).toBeGreaterThan(20);
  });
  it("SH2: `sharing` is the same tags without the title and the description (for a layout beside a page whose own metadata is pinned); no web address is typed in the helper", () => {
    const page = { title: "Plans", description: "Planned prices. Nothing is for sale." };
    expect(withShare(page)).toEqual({ ...page, ...sharing(page) });
    expect(Object.keys(sharing(page))).toEqual(["openGraph", "twitter"]);
    expect(readFileSync("lib/shell/share.ts", "utf8").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n")).not.toMatch(/https?:\/\//);
  });
  it("SH3: the preview picture: public/share.jpg, a 1200 by 630 JPEG under 300 KB", () => {
    const file = `public${SHARE_PICTURE}`;
    expect(existsSync(file), file).toBe(true);
    expect(statSync(file).size, file).toBeLessThan(300 * 1024);
    const bytes = readFileSync(file);
    expect([bytes[0], bytes[1]], "a JPEG starts with FFD8").toEqual([0xff, 0xd8]);
    // the first start-of-frame marker holds the height and the width
    let at = 2;
    while (at < bytes.length && !(bytes[at] === 0xff && [0xc0, 0xc1, 0xc2].includes(bytes[at + 1]))) at += 2 + bytes.readUInt16BE(at + 2);
    expect([bytes.readUInt16BE(at + 7), bytes.readUInt16BE(at + 5)], "width, height").toEqual([1200, 630]);
  });
  it("SH4: the root layout shares the title (the demo takes it from there); the privacy, plans and applications pages do it in a layout beside them (their `metadata` is pinned by older tests)", () => {
    const code = (path: string) => readFileSync(path, "utf8").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
    expect(code("app/layout.tsx")).toContain("withShare(");
    expect(code("app/layout.tsx")).not.toContain("metadataBase");
    expect(code("app/demo/v2/page.tsx")).not.toContain("metadata");
    for (const route of ["privacy", "plans", "applications"]) expect(code(`app/${route}/v2/layout.tsx`), route).toContain("sharing(");
  });
});
