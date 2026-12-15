// CR-102: the six types a requirement line gets in the first step of the grouping pass. Pure.
//   skill     a tool, a method or a field of knowledge ("SQL", "Bookkeeping"); only these are grouped by skill name
//   years     how long someone has worked, or a level, with no skill named ("0-2 years", "new grad")
//   degree    a school or university qualification or a certificate, with no skill named
//   language  a spoken or written language
//   trait     a personal quality or way of working
//   other     anything else: places, hours, travel, permits, benefits, tasks
// Years, degrees and languages are counted by code on their own (count.ts, `kindTable`).

export const LINE_KINDS = ["skill", "years", "degree", "language", "trait", "other"] as const;
export type LineKind = (typeof LINE_KINDS)[number];
export const COUNTED_KINDS = ["years", "degree", "language"] as const satisfies readonly LineKind[];
export type CountedKind = (typeof COUNTED_KINDS)[number];
