import type { Metadata } from "next";

// CR-79 B5: what a chat shows when a link to the site is pasted: the page's title and description (the ones the page already has: no new words) and a picture (public/share.jpg, 1200 by 630: the demo, invented
// data). The picture is named here and not found by Next's file convention (opengraph-image), because a page or layout that sets its own `openGraph` loses the picture of that convention (seen in the built
// pages). The address in the tags is Next's own: the production address on Vercel, localhost elsewhere (no address is typed in the code: tests/privacyInventory.test.ts I3). Tests: tests/shareTags.test.ts, e2e V2L-43.
export const SITE_NAME = "Career Co-pilot";
export const SHARE_PICTURE = "/share.jpg";
export const SHARE_ALT = "The demo: ten invented job ads, already checked, and the first one's result: you meet 3 of 4 must-have requirements.";

type Page = { title: string; description: string };

// only the sharing tags: for a layout beside a page whose own `metadata` is pinned by tests (title and description stay the page's)
export function sharing(page: Page): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      title: page.title,
      description: page.description,
      type: "website",
      siteName: SITE_NAME,
      images: [{ url: SHARE_PICTURE, width: 1200, height: 630, alt: SHARE_ALT }],
    },
    twitter: { card: "summary_large_image", title: page.title, description: page.description, images: [{ url: SHARE_PICTURE, alt: SHARE_ALT }] },
  };
}

// the page's own title and description, with the sharing tags
export const withShare = (page: Page): Metadata => ({ title: page.title, description: page.description, ...sharing(page) });
