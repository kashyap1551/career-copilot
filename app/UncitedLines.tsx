import { UNCITED_HOW, uncitedIntro } from "@/lib/cv/partMessages";

// EC-7: under the confirm box, the lines that look like lists of skills and gave none, with their own text so they can be copied. Display only: which
// lines these are is decided by lib/cv/parts.ts (uncitedListLines).
export default function UncitedLines({ lines, numbers }: { lines: string[]; numbers: number[] }) {
  if (numbers.length === 0) return null;
  return (
    <div className="flex flex-col gap-2 rounded border border-amber-500 p-3 text-sm">
      <p>{uncitedIntro(numbers)}</p>
      <ul className="list-disc pl-5">
        {numbers.map((n) => (
          <li key={n} className="break-words">{`${n}: ${lines[n - 1]}`}</li>
        ))}
      </ul>
      <p>{UNCITED_HOW}</p>
    </div>
  );
}
