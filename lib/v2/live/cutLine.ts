// CR-107 (3): a long CV line shows its first words, not the whole line, with a button for the rest. Pure code.
// A line of 120 characters or fewer is shown whole (null here). A longer one is cut at the last whole word that fits in 120 characters (a single word longer than that is cut at 120), a trailing comma, semicolon or
// colon is dropped, and "…" is added. Line breaks and runs of spaces count as one space, as the page shows them.
export const LINE_SHOWN = 120;

export function cutLine(text: string): string | null {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= LINE_SHOWN) return null;
  let cut = flat.slice(0, LINE_SHOWN);
  if (flat[LINE_SHOWN] !== " ") {
    const at = cut.lastIndexOf(" ");
    if (at > 0) cut = cut.slice(0, at);
  }
  return `${cut.trimEnd().replace(/[,;:]+$/, "")}…`;
}
