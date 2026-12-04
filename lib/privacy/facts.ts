// Step 9.3, stage 2.2 (docs/PLAN-9.3.md section 3 and amendments A2, A3, A13): the facts the privacy page may state about the services we use.
//
// A fact is either NOT CONFIRMED (the page shows the fixed "not confirmed yet" sentence: no kind, no source, no date) or CONFIRMED, and then it
// says whether it is a QUOTATION (the provider's own sentence, shown in quotation marks with its source named) or an OBSERVATION (a plain statement
// of what the owner or the reviewer saw, with where and when), and it always has a source and an ISO date.
//
// Nothing here is written from memory. A fact becomes confirmed only when the owner brings the words or the observation, and the commit that flips
// it also changes its pinned copy in tests/privacyFacts.test.ts. While any fact is not confirmed, the gate test F3 fails when it is run with
// PRIVACY_GATE=1 (before any other person's CV goes through the live page, and before the link is shared for AI use).
//
// CR-13 (2026-12-04): U1, U3, U4b, U5 and U6 are confirmed; the reviewer checked them that day in the owner's browser and on the services' own pages,
// and the owner approved the words as written. U3b (which data centre) is new and open.
// CR-14 (2026-12-04, the owner's decision): U4b is "observed", so the page no longer shows our sentence as Vercel's words (only the part in curly
// quotes is theirs). U4c (how long the firewall view's records are kept) is new and open. The gate names U3b and U4c.

export type Fact =
  | { id: string; status: "not-confirmed"; words: string; source: ""; date: "" }
  | { id: string; status: "confirmed"; kind: "quoted" | "observed"; words: string; source: string; date: string };

export const FACTS: Fact[] = [
  {
    id: "U1",
    status: "confirmed",
    kind: "quoted",
    words: "Groq does not use customer data to train any models for Groq’s own purposes.",
    source: "Groq Trust Center (trust.groq.com/faq), answer to 'How long is customer data retained?'",
    date: "2026-12-04",
  },
  {
    id: "U2a",
    status: "confirmed",
    kind: "quoted",
    words:
      "Starting October 15, 2025, Groq may store inputs and outputs for up to 30 days, strictly for purposes of maintaining system reliability and compliance. Enable to opt out of storing input and output data.",
    source: "Groq console, Data Controls page, as shown in our account",
    date: "2026-11-25",
  },
  {
    id: "U2b",
    status: "confirmed",
    kind: "observed",
    words: "In the Groq console, Zero Data Retention for inference calls (the setting called Inference APIs ZDR) is switched on for our account.",
    source: "Groq console, Data Controls page",
    date: "2026-11-25",
  },
  {
    id: "U3",
    status: "confirmed",
    kind: "quoted",
    words: "Groq currently has data centers in the United States, Australia, Canada, Finland, and Saudi Arabia.",
    source: "Groq Trust Center (trust.groq.com/faq), answer to 'Where are Groq’s data centers located?'",
    date: "2026-12-04",
  },
  { id: "U3b", status: "not-confirmed", words: "Not confirmed yet: which of these data centers handles your text.", source: "", date: "" },
  {
    id: "U4a",
    status: "confirmed",
    kind: "observed",
    words:
      "For each request the hosting service (Vercel) logs the time, the method, the path, the status, the host, your browser's user agent text, a request ID and the receiving location. Its firewall view also shows the visitor's IP address, country, network provider and browser type.",
    source: "Vercel dashboard: the Logs request detail and the Firewall Traffic view",
    date: "2026-11-25",
  },
  {
    id: "U4b",
    status: "confirmed",
    kind: "observed",
    words: "The hosting service’s documentation lists the retention of runtime logs as “1 hour of logs” on the Hobby plan, the plan this site uses.",
    source: "Vercel documentation, Runtime Logs, section Limits (vercel.com/docs/logs/runtime, last updated 2026-08-28); the plan is shown as Hobby in the Vercel dashboard",
    date: "2026-12-04",
  },
  { id: "U4c", status: "not-confirmed", words: "Not confirmed yet: how long the hosting service keeps the records of its firewall view.", source: "", date: "" },
  {
    id: "U5",
    status: "confirmed",
    kind: "observed",
    words: "Our server code runs in the hosting service’s Washington, D.C., USA (East) region (iad1).",
    source: "Vercel dashboard, project career-copilot, Settings, Functions, Function Region",
    date: "2026-12-04",
  },
  {
    id: "U6",
    status: "confirmed",
    kind: "observed",
    words: "No analytics code is in this app, and the hosting service’s own Web Analytics and Speed Insights are not switched on for this site.",
    source: "Vercel dashboard, project career-copilot, Analytics (shows Enable) and Speed Insights (not set up); live check F3 of docs/MANUAL-CHECK-9.3.md: no analytics request",
    date: "2026-12-04",
  },
  {
    id: "U9",
    status: "confirmed",
    kind: "observed",
    words:
      "To limit abuse, the hosting service counts requests to paths that start with /api/ for each IP address in 60-second windows, and refuses a request with 'Too Many Requests' (429) after 10.",
    source: "Vercel Firewall rule api-rate-limit, checked live",
    date: "2026-11-25",
  },
];

// The facts the privacy page shows under "Cookies and analytics"; every other confirmed fact is shown under "Who processes your text" (CR-13).
export const COOKIE_FACT_IDS: readonly string[] = ["U6"];
