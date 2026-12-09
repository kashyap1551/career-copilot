import type { ReactNode } from "react";
import type { Metadata } from "next";
import { sharing } from "@/lib/shell/share";
import { metadata as page } from "./page";

// CR-79: this page's own title and description, repeated for a link pasted into a chat, with the picture (lib/shell/share.ts). A layout and not the page's `metadata`, which tests pin to the title and the description.
export const metadata: Metadata = sharing(page as { title: string; description: string });

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
