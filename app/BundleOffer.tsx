"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { BUNDLE_BUTTON, BUNDLE_LINK, BUNDLE_NOTE } from "@/lib/shell/launchWording";

// CR-31 C: the "complete bundle" button. It SELLS NOTHING: a click only shows a note on the page. No window, no field, no request, nothing kept. The
// button is there for people who look at the portfolio, to show how the product could earn money. The one link goes to the plans page, and is not
// fetched ahead of a click on it.

export function BundleBody({ open, onPress }: { open: boolean; onPress: () => void }) {
  const noteId = useId();
  return (
    <div className="stack">
      <div>
        <button className="btn btn-secondary" aria-expanded={open} aria-controls={noteId} onClick={onPress}>
          {BUNDLE_BUTTON}
        </button>
      </div>
      {/* always there, empty until the click, so that a screen reader hears the note appear */}
      <div id={noteId} role="status" className="empty:hidden">
        {open && (
          <p className="callout">
            {BUNDLE_NOTE}{" "}
            <Link href="/plans" prefetch={false} className="link">
              {BUNDLE_LINK}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

export default function BundleOffer() {
  const [open, setOpen] = useState(false);
  return <BundleBody open={open} onPress={() => setOpen((v) => !v)} />;
}
