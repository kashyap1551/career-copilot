import type { Metadata } from "next";
import "./globals.css";
import { THEME_BEFORE_PAINT } from "./theme";
import SiteFooter from "./SiteFooter";
import TopBar from "./TopBar";

export const metadata: Metadata = {
  title: "Career Co-pilot",
  description: "Paste a job ad and see where you stand, requirement by requirement.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // ST-8: a kept Light/Dark choice puts data-theme on <html> before React takes over (app/theme.ts), so its attributes are not compared.
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BEFORE_PAINT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <TopBar />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
