import { useId } from "react";
import { DETAILS } from "@/lib/shell/launchWording";

// CR-31 B: a long notice as one short line, with the full text under "Details" (a native disclosure: keyboard and screen reader get it for free, and
// the full text is in the page from the start). It draws no box of its own: the place that uses it chooses the box. The short line describes the
// "Details" control, so several of them on a page can be told apart.

export default function ShortNotice({ short, full }: { short: string; full: string }) {
  const id = useId();
  return (
    <>
      <p id={id}>{short}</p>
      <details className="notice-details">
        <summary aria-describedby={id}>{DETAILS}</summary>
        <p>{full}</p>
      </details>
    </>
  );
}
