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
// CR-16 (2026-12-04): U3b and U4c are confirmed, both "observed" (in U3b only the part in curly quotes is Groq's words); the reviewer checked them that
// day in the owner's browser and the owner approved the words as written. No fact is open.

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
  {
    id: "U3b",
    status: "confirmed",
    kind: "observed",
    words:
      "Groq’s Trust Center says that “Enterprise tier customers can work with Groq to call regional API endpoints to process customer data in available countries or regions.” This site uses Groq’s free plan, so it cannot choose which of these data centers handles your text.",
    source:
      "Groq Trust Center (trust.groq.com/faq), answer to 'Does Groq agree to data residency or data processing in a particular country or region only?'; the Groq console, Settings, Billing, Plans, shows Free as the current plan",
    date: "2026-12-04",
  },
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
  {
    id: "U4c",
    status: "confirmed",
    kind: "observed",
    words:
      "On the plan this site uses, the hosting service’s firewall view shows at most the past day; longer views, up to 30 days, need a paid add-on this site does not have. Its documentation on this view does not say how long it keeps these records.",
    source:
      "Vercel dashboard, project career-copilot, Firewall, time range menu (Live, Past Hour, Past Day; Past 3, 7, 14 and 30 Days marked Observability Plus, a paid add-on); Vercel documentation, Firewall Observability (vercel.com/docs/vercel-firewall/firewall-observability, last updated 2026-09-10), which gives no retention period",
    date: "2026-12-04",
  },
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

// ---- CR-62: version 2 ---------------------------------------------------------------------------------------------------------------------------

// The facts of the list above that are about Groq, version 1's AI service. With the switch V2_ENABLED on, no page sends text to it, so /privacy leaves them out.
export const V1_ONLY_FACT_IDS: readonly string[] = ["U1", "U2a", "U2b", "U3", "U3b"];

// What each sentence of lib/privacy/messagesV2.ts rests on. FOR US, NOT FOR THE PAGE: no page shows this list.
// "code": the files of this repository that do what the sentence says, as read on the date. "quoted": the provider's own words on the date (markdown marks left out). "observed": seen elsewhere, named.
export type V2Source =
  | { sentences: string[]; kind: "code" | "observed"; source: string; date: string; words?: string }
  | { sentences: string[]; kind: "quoted"; source: string; date: string; words: string };

export const V2_SOURCES: V2Source[] = [
  { sentences: ["P1"], kind: "code", source: "app/v2/V2Live.tsx, lib/cv/fileToText.ts, lib/v2/live/openrouterModel.ts, lib/v2/live/config.ts", date: "2026-12-08" },
  { sentences: ["P2"], kind: "code", source: "lib/v2/cvLines.ts, lib/cv/redact.ts, lib/schemas/cv.ts, lib/v2/live/handler.ts", date: "2026-12-08" },
  { sentences: ["P3"], kind: "code", source: "lib/v2/live/pipeline.ts", date: "2026-12-08" },
  { sentences: ["P4"], kind: "code", source: "lib/v2/live/config.ts, lib/v2/live/openrouterModel.ts", date: "2026-12-08" },
  {
    sentences: ["P4"],
    kind: "quoted",
    source: "OpenRouter documentation, Provider Routing (openrouter.ai/docs/guides/routing/provider-selection), sections on data policies and on Zero Data Retention",
    date: "2026-12-08",
    words:
      "deny: use only providers which do not collect user data. When zdr is set to true, the request will only be routed to ZDR endpoints. Safety Retention endpoints (which may retain prompts and responses from any request, only to prevent abuse, and don't train on them) are also eligible unless your privacy settings or guardrail are set to ZDR only.",
  },
  {
    sentences: ["P4"],
    kind: "quoted",
    source: "OpenRouter documentation, Zero Data Retention (openrouter.ai/docs/guides/features/zdr)",
    date: "2026-12-08",
    words:
      "Zero Data Retention (ZDR) means no routine storage of prompts or responses after processing, apart from the CSAM exception described on this page. If you haven't chosen, self-serve accounts allow Safety Retention and enterprise accounts use ZDR only.",
  },
  { sentences: ["P5"], kind: "code", source: "lib/v2/callModel.ts, lib/v2/live/openrouterModel.ts, lib/v2/live/pipeline.ts", date: "2026-12-08" },
  { sentences: ["P6"], kind: "code", source: "lib/v2/live/handler.ts, app/api/v2/check/route.ts, app/v2/V2Live.tsx", date: "2026-12-08" },
  { sentences: ["P7", "P7c"], kind: "code", source: "lib/v2/live/callLog.ts, lib/v2/live/handler.ts", date: "2026-12-08" },
  { sentences: ["P7b"], kind: "code", source: "lib/v2/live/handler.ts", date: "2026-12-08" },
  { sentences: ["P7d"], kind: "observed", source: "Fact U4b above (Vercel documentation, Runtime Logs, and the plan shown in the Vercel dashboard)", date: "2026-12-04" },
  { sentences: ["P8"], kind: "code", source: "lib/v2/live/dailyCap.ts, lib/v2/live/config.ts, lib/v2/live/handler.ts", date: "2026-12-08" },
  { sentences: ["P9"], kind: "code", source: "app/api/v2/check/route.ts, lib/v2/live/openrouterModel.ts", date: "2026-12-08" },
  { sentences: ["P10"], kind: "code", source: "lib/v2/live/pipeline.ts, lib/v2/live/config.ts", date: "2026-12-08" },
  { sentences: ["J1", "J6"], kind: "code", source: "lib/joblink/readLink.ts, lib/joblink/robots.ts, lib/joblink/handler.ts", date: "2026-12-08" },
  { sentences: ["J2"], kind: "code", source: "app/linkRead.ts, app/v2/V2Live.tsx", date: "2026-12-08" },
  { sentences: ["J3"], kind: "code", source: "lib/joblink/guardedGet.ts", date: "2026-12-08" },
  { sentences: ["J4"], kind: "code", source: "lib/joblink/readLink.ts, lib/joblink/robots.ts, lib/joblink/adapters.ts", date: "2026-12-08" },
  { sentences: ["J5"], kind: "code", source: "lib/joblink/blockedSites.ts", date: "2026-12-08" },
  { sentences: ["J7"], kind: "code", source: "lib/joblink/config.ts, lib/joblink/handler.ts", date: "2026-12-08" },
];

// CR-94: what the Market view's and interview prep's sentences rest on (lib/privacy/messagesMarket.ts). Shown only with their switches on.
export const MARKET_SOURCES: V2Source[] = [
  { sentences: ["PM1"], kind: "code", source: "app/v2/market/browserStore.ts, lib/v2/market/saved.ts", date: "2026-12-14" },
  { sentences: ["PM2"], kind: "code", source: "app/v2/market/MarketView.tsx, app/v2/market/AddToMarket.tsx, lib/v2/market/handler.ts, lib/v2/market/group.ts", date: "2026-12-15" },
  { sentences: ["PM3"], kind: "code", source: "lib/v2/market/handler.ts, lib/v2/market/gap.ts, lib/schemas/cv.ts", date: "2026-12-14" },
  { sentences: ["PM4"], kind: "code", source: "lib/v2/live/openrouterModel.ts, lib/v2/callModel.ts", date: "2026-12-14" },
  { sentences: ["PM5"], kind: "code", source: "lib/v2/ai/aiLog.ts", date: "2026-12-14" },
  { sentences: ["PM6"], kind: "code", source: "lib/v2/market/cap.ts, lib/v2/market/config.ts", date: "2026-12-14" },
  { sentences: ["PI1"], kind: "code", source: "app/v2/market/MarketView.tsx, lib/v2/interview/handler.ts, lib/v2/live/openrouterModel.ts, lib/v2/callModel.ts, lib/schemas/cv.ts", date: "2026-12-14" },
  { sentences: ["PI2"], kind: "code", source: "lib/v2/market/saved.ts", date: "2026-12-14" },
  { sentences: ["PI3"], kind: "code", source: "lib/v2/ai/aiLog.ts, lib/v2/interview/cap.ts, lib/v2/interview/config.ts", date: "2026-12-14" },
  { sentences: ["R1"], kind: "code", source: "lib/v2/live/handler.ts, app/v2/market/AddToMarket.tsx, app/v2/market/browserStore.ts", date: "2026-12-14" },
  { sentences: ["R2"], kind: "code", source: "app/SavedControls.tsx, app/v2/market/browserStore.ts", date: "2026-12-14" },
];

// CR-101: what the sentences of lib/privacy/messagesAfter.ts rest on. Approved by the reviewer (an AI, not the owner) on 2026-12-15 (CR-103, docs/SWITCH-ON-WORDS.md, S120 to S128); shown only with their switches on. AS5 is the Market view's PM5, unchanged.
export const AFTER_SOURCES: V2Source[] = [
  { sentences: ["AS1"], kind: "code", source: "app/v2/AfterCheck.tsx, lib/v2/market/handler.ts, lib/v2/market/gap.ts, lib/schemas/cv.ts", date: "2026-12-15" },
  { sentences: ["AS2"], kind: "code", source: "app/v2/AfterCheck.tsx, lib/v2/interview/handler.ts, lib/schemas/cv.ts", date: "2026-12-15" },
  { sentences: ["AS3"], kind: "code", source: "lib/v2/live/openrouterModel.ts, lib/v2/callModel.ts", date: "2026-12-15" },
  { sentences: ["AS4"], kind: "code", source: "app/v2/AfterCheck.tsx", date: "2026-12-15" },
  { sentences: ["AS6"], kind: "code", source: "lib/v2/market/cap.ts, lib/v2/market/config.ts", date: "2026-12-15" },
  { sentences: ["AS7"], kind: "code", source: "lib/v2/interview/cap.ts, lib/v2/interview/config.ts", date: "2026-12-15" },
  { sentences: ["AT2"], kind: "code", source: "lib/v2/ats/read.ts, app/v2/ats/AtsCheck.tsx", date: "2026-12-15" },
];
