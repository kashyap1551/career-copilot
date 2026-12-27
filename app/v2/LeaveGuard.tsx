"use client";

import { useEffect } from "react";

// CR-132 (finding F57): nothing typed here is kept in the browser, so closing or reloading the page would lose a pasted CV and ad. While there is one, the browser asks first, in its own words.
export default function LeaveGuard({ typed }: { typed: boolean }) {
  useEffect(() => {
    if (!typed) return;
    const ask = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = ""; // older browsers
    };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [typed]);
  return null;
}
