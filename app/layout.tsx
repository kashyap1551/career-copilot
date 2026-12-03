import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Career Co-pilot",
  description: "Paste a job ad and see where you stand, requirement by requirement.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
