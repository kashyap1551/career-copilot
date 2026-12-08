"use client";

import { useSwitchedOn } from "../SwitchedOn";

// CR-63 B: the list of one plan. A plan may have another list for version 2 switched on.
export default function PlanItems({ items, whenOn }: { items: string[]; whenOn?: string[] }) {
  const switchedOn = useSwitchedOn();
  return (
    <ul className="flex list-disc flex-col gap-2 pl-5">
      {(switchedOn && whenOn ? whenOn : items).map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
