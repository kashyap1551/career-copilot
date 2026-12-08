import type { Metadata } from "next";
import SwitchedOn from "../../SwitchedOn";
import ApplicationsPage, { metadata as plain } from "../page";

// CR-63 B: /applications with version 2 switched on (proxy.ts serves it under /applications): the same page, with the approved replacements.

export const metadata: Metadata = plain;
export const ensureStatic = "navigation";

export default function ApplicationsSwitchedOnPage() {
  return (
    <SwitchedOn>
      <ApplicationsPage />
    </SwitchedOn>
  );
}
