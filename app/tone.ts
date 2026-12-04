// ST-3: the colour that goes with a fit label or a requirement row. DECORATION ONLY: the level and the status are decided by lib/engine and shown in
// words; this reads those words to pick one of the four calm colours, and anything it does not know is "unsure". Pure.

export type Tone = "good" | "part" | "gap" | "unsure";

export function toneOfLabel(label: string): Tone {
  if (/^(Strong|Good)( |$)/.test(label)) return "good";
  if (/^Stretch( |$)/.test(label)) return "part";
  if (/^Long shot( |$)/.test(label)) return "gap";
  return "unsure";
}

export function toneOfStatus(status: "met" | "missing" | "unlisted"): Tone {
  return status === "met" ? "good" : status === "missing" ? "gap" : "unsure";
}
