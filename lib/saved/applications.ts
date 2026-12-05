// CR-36: what the applications board keeps about one saved ad: a status, a next-step date and a note. It is an OPTIONAL field of the saved ad's own record
// (lib/saved/types.ts), so it cannot outlive the ad: deleting the ad, or everything, takes it too. An ad saved before has none and reads as the default.
// It is read through `applicationOf`, which never fails: anything it does not understand becomes the default, and never makes the ad unreadable. Pure.

export const STATUSES = ["to-apply", "applied", "interview", "offer", "closed"] as const;
export type Status = (typeof STATUSES)[number];
export const NOTE_MAX = 280;

export type Application = { status: Status; nextStepDate: string | null; note: string };

const isStatus = (v: unknown): v is Status => (STATUSES as readonly unknown[]).includes(v);

// What is kept, whatever was handed in: a known status, a date as YYYY-MM-DD or none, a note of at most NOTE_MAX characters.
export function cleanApplication(value: unknown): Application {
  const v = (typeof value === "object" && value !== null ? value : {}) as { status?: unknown; nextStepDate?: unknown; note?: unknown };
  return {
    status: isStatus(v.status) ? v.status : "to-apply",
    nextStepDate: typeof v.nextStepDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.nextStepDate) ? v.nextStepDate : null,
    note: typeof v.note === "string" ? v.note.slice(0, NOTE_MAX) : "",
  };
}

export const applicationOf = (record: { application?: unknown }): Application => cleanApplication(record.application);
