import type { Metadata } from "next";
import "./globals.css";
import { withShare } from "@/lib/shell/share";
import { THEME_BEFORE_PAINT } from "./theme";
import SiteFooter from "./SiteFooter";
import TopBar from "./TopBar";
import { marketEnabled, menuHasBoard } from "@/lib/v2/market/config";
import { atsEnabled } from "@/lib/v2/ats/config";

// CR-79: the same title and description as before, now also for a link pasted into a chat (the tags and the picture: lib/shell/share.ts)
export const metadata: Metadata = withShare({ title: "Career Co-pilot", description: "Paste a job ad and see where you stand, requirement by requirement." });

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // ST-8: a kept Light/Dark choice puts data-theme on <html> before React takes over (app/theme.ts), so its attributes are not compared.
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BEFORE_PAINT }} />
      </head>
      <body className="min-h-full flex flex-col">
        {/* CR-88: read when the site is built, as every page is; on Vercel a changed setting needs a new build anyway */}
        <TopBar market={marketEnabled()} v2={!menuHasBoard()} files={atsEnabled()} />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
