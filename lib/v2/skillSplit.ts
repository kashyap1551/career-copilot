// CR-45c part C: one skill, one item. The CV prompt asks the AI to name each skill alone with its level in its own field (lib/v2/promptsC.ts). This is the safety net in
// plain code for an answer that still joins two skills ("Git and GitHub") or puts a level or a category in the name ("SQL basics", "CRM (HubSpot)"). Pure: no AI.
//
// Split at " and ", " & ", "/" and "," inside an item. "X (Y)" gives X and Y when Y is a product or tool name (it starts with a capital letter or a digit, in every
// word, and is not a level); "X (basics)" gives X with the level. A trailing or leading level word ("basics", "fluent", ...) is the item's level; after "and", "&" or a
// slash it is shared with the items before it ("JavaScript and TypeScript basics"), after a comma it is not. The original phrase is kept as each piece's `quote`.
// Known limits (written in docs/v2/CV-2-PLAN.md): a name that is really one thing with " and " or "/" in it and is not in the short list below is split; German "und"
// is not a separator.

export type SkillPiece = { name: string; level: string | null; quote: string };

const LEVEL = String.raw`basics|basic|fundamentals|concepts|beginner|intermediate|advanced|fluent|proficient|familiar|expert|working knowledge|good knowledge|grundkenntnisse|grundlagen|fortgeschritten`;
const LEVEL_ONLY = new RegExp(`^(?:${LEVEL})$`, "iu");
const LEVEL_END = new RegExp(`^(.*\\S)\\s+(${LEVEL})$`, "iu");
const LEVEL_START = new RegExp(`^(basic|beginner|intermediate|advanced|fluent|proficient|fortgeschritten)\\s+(\\S.*)$`, "iu");

// names that look like two skills but are one; matched whole, in any case, and put back as they were
const KEEP = ["pick and pack", "research and development", "mergers and acquisitions", "profit and loss", "supply and demand", "terms and conditions", "health and safety", "ci/cd", "pr/faq", "a/b", "tcp/ip", "i/o", "ui/ux", "b2b/b2c"];
const KEEP_RE = new RegExp(`(?<![\\p{L}\\p{N}])(?:${KEEP.map((k) => k.replace(/[/]/g, "\\/")).join("|")})(?![\\p{L}\\p{N}])`, "giu");

const PRIVATE = "\u0001";
const SEPARATOR = /(\s+and\s+|\s+&\s+|\s*\/\s*|\s*,\s*)/iu;

const tidy = (s: string) => s.replace(/\s+/g, " ").replace(/^[\s,;:(]+|[\s,;:)]+$/gu, "").trim();

// a product or tool name: every word starts with a capital letter or a digit, and it is not a level word
const isProduct = (y: string) => {
  const t = y.trim();
  return t !== "" && !LEVEL_ONLY.test(t) && t.split(/\s+/).every((w) => /^[\p{Lu}\d]/u.test(w));
};

function withLevel(text: string): { name: string; level: string | null } {
  const end = LEVEL_END.exec(text);
  if (end) return { name: tidy(end[1]), level: end[2] };
  const start = LEVEL_START.exec(text);
  if (start) return { name: tidy(start[2]), level: start[1] };
  return { name: text, level: null };
}

export function splitSkill(raw: string): SkillPiece[] {
  const original = raw;
  const whole = (): SkillPiece[] => [{ name: raw.includes("(") ? raw.trim() : tidy(raw) || raw, level: null, quote: original }];
  const kept: string[] = [];
  const masked = raw.replace(KEEP_RE, (m) => {
    kept.push(m);
    return `${PRIVATE}${kept.length - 1}${PRIVATE}`;
  });
  const restore = (s: string) => s.replace(new RegExp(`${PRIVATE}(\\d+)${PRIVATE}`, "g"), (_, i: string) => kept[Number(i)]);

  // 1. one bracket pair: "X (Y)"
  let text = masked;
  const extra: SkillPiece[] = [];
  const bracket = /^([^()]*)\(([^()]*)\)([^()]*)$/u.exec(masked);
  if (masked.includes("(") || masked.includes(")")) {
    if (!bracket) return whole();
    const head = tidy(`${bracket[1]} ${bracket[3]}`);
    const inner = tidy(bracket[2]);
    if (head === "" || inner === "") return whole();
    if (LEVEL_ONLY.test(inner)) {
      return [{ name: restore(head), level: inner, quote: original }];
    }
    const parts = inner.split(/\s*,\s*|\s+and\s+|\s+&\s+/iu).map(tidy).filter(Boolean);
    if (parts.length === 0 || !parts.every(isProduct)) return whole();
    text = head;
    for (const part of parts) extra.push({ name: restore(part), level: null, quote: original });
  }

  // 2. the separators, keeping which one stood before each piece
  const tokens = text.split(SEPARATOR);
  const pieces: { text: string; joinedBefore: "none" | "comma" | "other" }[] = [];
  for (let i = 0; i < tokens.length; i += 2) {
    const sep = i === 0 ? "none" : tokens[i - 1].trim() === "," ? "comma" : "other";
    pieces.push({ text: tidy(tokens[i]), joinedBefore: sep });
  }

  // 3. the level of each piece; one at the end of a piece is shared with the pieces before it that were joined by "and", "&" or a slash
  const out: { name: string; level: string | null }[] = pieces.map((p) => withLevel(p.text));
  for (let i = out.length - 1; i > 0; i--) {
    if (out[i].level !== null && out[i - 1].level === null && pieces[i].joinedBefore === "other") out[i - 1] = { ...out[i - 1], level: out[i].level };
  }
  const result: SkillPiece[] = [];
  for (const o of out) {
    if (o.name === "") continue;
    result.push({ name: restore(o.name), level: o.level, quote: original });
  }
  if (result.length === 0) return whole();
  // a piece that is only a level word ("basics") was never a name: keep the original item unchanged
  if (result.length === 1 && LEVEL_ONLY.test(result[0].name)) return whole();
  return [...result, ...extra].map((p) => ({ ...p, name: p.name.trim() }));
}
