import type { Metadata } from "next";
import SwitchedOn from "../../SwitchedOn";
import PlansPage, { metadata as plain } from "../page";

// CR-63 B: /plans with version 2 switched on (proxy.ts serves it under /plans): the same page, with the approved replacements.

export const metadata: Metadata = plain;
export const ensureStatic = "navigation";

export default function PlansSwitchedOnPage() {
  return (
    <SwitchedOn>
      <PlansPage />
    </SwitchedOn>
  );
}
