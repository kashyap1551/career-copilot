import { UNCITED_HOW, uncitedIntro } from "@/lib/cv/partMessages";
import { UNCITED_SHORT } from "@/lib/shell/launchWording";
import ShortNotice from "./ShortNotice";

// EC-7: under the confirm box, the lines that look like lists of skills and gave none, with their own text so they can be copied. Display only: which
// lines these are is decided by lib/cv/parts.ts (uncitedListLines).
export default function UncitedLines({ lines, numbers }: { lines: string[]; numbers: number[] }) {
  if (numbers.length === 0) return null;
  return (
    <div className="callout callout-warn flex flex-col gap-2">
      <p>{uncitedIntro(numbers)}</p>
      <ul className="list-disc pl-5">
        {numbers.map((n) => (
          <li key={n} className="break-words">{`${n}: ${lines[n - 1]}`}</li>
        ))}
      </ul>
      <div className="notice">
        <ShortNotice short={UNCITED_SHORT} full={UNCITED_HOW} />
      </div>
    </div>
  );
}
