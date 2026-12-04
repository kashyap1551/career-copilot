import { WHAT_TO_LEARN } from "@/lib/saved/messages";
import type { RoadmapBox } from "./roadmap";

// Steps 7.1 and 7.3: the "What to learn" box, drawn (Part A, Part B, then the timeline). It only maps the lines of `roadmapBox` (app/roadmap.ts) to elements: no sentence is
// written here, there is no button, no form, no effect and no storage or network call. It reads nothing but its prop.

const quiet = "muted";

export default function RoadmapView({ box }: { box: RoadmapBox }) {
  const hasNote = box.noProfile !== null;
  const hasPartA = box.partA.length !== 0;
  const hasPartB = box.partB.length !== 0;
  const hasTimeline = box.timeline.length !== 0;
  if (!hasNote && !hasPartA && !hasPartB && !hasTimeline) return null; // nothing saved: no box

  return (
    <section aria-label={WHAT_TO_LEARN} className="card stack">
      <p className="section-title">{WHAT_TO_LEARN}</p>
      {hasNote && <p className={quiet}>{box.noProfile}</p>}
      {hasPartA && (
        <ul className="flex flex-col gap-2">
          {box.partA.map((line, i) => (
            <li key={`${i}-${line}`}>{line}</li>
          ))}
        </ul>
      )}
      {hasPartB && (
        <ul className="flex flex-col gap-2">
          {box.partB.map((line, i) => (
            <li key={`${i}-${line}`}>{line}</li>
          ))}
        </ul>
      )}
      {hasTimeline && (
        <ul className="flex flex-col gap-1">
          {box.timeline.map((line, i) => (
            <li key={`${i}-${line}`}>{line}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
