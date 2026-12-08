import SwitchedOn from "../../../SwitchedOn";
import DemoApplicationsPage from "../page";

// CR-63 B: /demo/applications with version 2 switched on (proxy.ts serves it under that address): the same page, with the approved replacements.

export default function DemoApplicationsSwitchedOnPage() {
  return (
    <SwitchedOn>
      <DemoApplicationsPage />
    </SwitchedOn>
  );
}
