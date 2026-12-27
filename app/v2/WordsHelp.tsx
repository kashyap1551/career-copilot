import { WORDS_LINES, WORDS_TITLE } from "@/lib/v2/live/resultHelpWording";

// CR-132 (findings F5, F47): what the words of a result mean. A button and a popover, not a fold: the app keeps the page left behind in the document, and a fold there was taken for the next page's first
export default function WordsHelp() {
  return (
    <>
      <button type="button" className="btn-quiet words-help self-start small" popoverTarget="words-help">
        {WORDS_TITLE}
      </button>
      <div id="words-help" popover="auto" className="words-pop small">
        <ul className="flex flex-col gap-2">
          {WORDS_LINES.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    </>
  );
}
