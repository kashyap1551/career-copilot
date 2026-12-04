import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "@playwright/test";

// ST-5: one picture per screen size with the main states side by side, for the owner to look through. `npm run e2e:sheets`, after `npm run e2e`.
// Not a test. It makes review-desktop.png and review-phone.png from e2e/screenshots, and, when e2e/screenshots-before (the unstyled page) is there,
// before-desktop.png and before-phone.png from it. All four are written to e2e/screenshots (not committed).

const STATES = ["01-start", "03-confirm", "06-long-done", "07-long-failed", "08-ad-report", "11-privacy"];
const SIZES = [
  { size: "desktop", columns: 2, width: 640 }, // a 1280 wide screen at half size
  { size: "phone", columns: 3, width: 390 }, // the real phone width
];
const GAP = 24;
// ST-8: E2E_SCHEME=dark makes the same sheets from the dark projects' pictures (review-desktop-dark.png and review-phone-dark.png).
const DARK = process.env.E2E_SCHEME === "dark" ? "-dark" : "";

async function main() {
  const browser = await chromium.launch();
  try {
    for (const [from, prefix] of [["screenshots", "review"], ["screenshots-before", "before"]]) {
      if (!existsSync(join("e2e", from))) {
        console.log(`no e2e/${from}: ${prefix} sheets not made`);
        continue;
      }
      for (const { size, columns, width } of SIZES) {
        if (!existsSync(join("e2e", from, `${size}${DARK}`))) continue;
        const cells = STATES.map((state) => {
          const data = readFileSync(join("e2e", from, `${size}${DARK}`, `${state}.png`)).toString("base64");
          return `<figure><figcaption>${state}</figcaption><img src="data:image/png;base64,${data}" alt=""></figure>`;
        }).join("");
        const total = columns * width + (columns + 1) * GAP;
        const page = await browser.newPage({ viewport: { width: total, height: 800 } });
        await page.setContent(
          `<!doctype html><style>body{margin:0;padding:${GAP}px;background:#33333a;font:13px system-ui,sans-serif;color:#fff;display:grid;` +
            `grid-template-columns:repeat(${columns},${width}px);gap:${GAP}px;align-items:start}figure{margin:0}figcaption{margin-bottom:6px}` +
            `img{display:block;width:${width}px;height:auto}</style>${cells}`,
          { waitUntil: "load" },
        );
        const out = join("e2e", "screenshots", `${prefix}-${size}${DARK}.png`);
        await page.screenshot({ path: out, fullPage: true });
        await page.close();
        console.log(resolve(out));
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
