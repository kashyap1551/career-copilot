import SwitchedOn from "../../SwitchedOn";
import DemoPage from "../page";

// CR-63 B: /demo with version 2 switched on (proxy.ts serves it under /demo): the same page, with the approved replacements.

export default function DemoSwitchedOnPage() {
  return (
    <SwitchedOn>
      <DemoPage />
    </SwitchedOn>
  );
}
