import type { NextConfig } from "next";

// CR-22: the browser test of the demo's bullets block (playwright.demo-bullets.config.ts) builds once with a small invented fixture in the place of the
// prepared file. CR-32: the same for the demo's interview pack. Nothing else sets this variable, and a build on Vercel ignores it.
const demoBulletsFixture = process.env.E2E_DEMO_BULLETS === "fixture" && !process.env.VERCEL;

// CR-132 (finding F34): what every answer says about itself. Scripts and styles of the page itself only ('unsafe-inline' for the theme script of the head and the framework's own; a nonce would end the
// static pages: node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md, "Without Nonces"). 'wasm-unsafe-eval' and blob workers are the PDF reader's. No address outside this site.
const dev = process.env.NODE_ENV === "development";
const contentPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

// CR-133: whether the menu has the CV file check is fixed when the site is built, for the server and the browser alike (node_modules/next/dist/docs/.../next-config-js/env.md). Read at request time, a
// page built earlier and the server could disagree about the menu (React error 418 in e2e/after.flow.ts). On Vercel a changed switch needs a new build anyway.
const on = (value: string | undefined) => value?.trim().toLowerCase() === "true";

const nextConfig: NextConfig = {
  env: { MENU_FILE_CHECK: String(on(process.env.V2_ENABLED) && on(process.env.ATS_ENABLED)) },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: contentPolicy },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    ...(demoBulletsFixture
      ? { resolveAlias: { "@/lib/demo/preparedBullets.json": "./e2e/fixtures/demoBullets.json", "@/lib/demo/preparedPacks.json": "./e2e/fixtures/demoPacks.json" } }
      : {}),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
