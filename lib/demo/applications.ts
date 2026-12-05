import type { Application } from "../saved/applications";

// CR-36 C: the invented statuses, dates and notes of the demo's board, by the ad's title; an ad that is not here has none. They are part of this page:
// nothing is saved and nothing is sent. Approved by the reviewer in CR-37.

export const DEMO_APPLICATIONS: Record<string, Application> = {
  "Insight Analyst": { status: "applied", nextStepDate: "2026-12-11", note: "Sent the CV on the company's job page." },
  "Dashboard Specialist": { status: "interview", nextStepDate: "2026-12-15", note: "First call with the team lead: bring a dashboard to talk about." },
  "Revenue Analyst": { status: "offer", nextStepDate: "2026-12-18", note: "Offer received; answer by this date." },
  "Records Clerk": { status: "closed", nextStepDate: null, note: "Decided not to apply: the shifts do not fit." },
};
