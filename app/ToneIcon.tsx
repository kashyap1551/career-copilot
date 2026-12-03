import type { Tone } from "./tone";

// ST-3: a small drawing beside a status word, so colour is not the only sign. Shapes only, hidden from screen readers: the word says it.
const SHAPES: Record<Tone, string> = {
  good: "M3.5 8.5l3 3 6-7", // a check mark
  part: "M3.5 8h9M8 8V3.5", // half of a plus
  gap: "M3.5 8h9", // a dash
  unsure: "M5.8 5.8a2.2 2.2 0 1 1 3.2 2c-.7.4-1 .9-1 1.7M8 12.4v.1", // a question mark, drawn
};

export default function ToneIcon({ tone }: { tone: Tone }) {
  return (
    <svg aria-hidden={true} focusable="false" viewBox="0 0 16 16" width="14" height="14" className="shrink-0">
      <path d={SHAPES[tone]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
