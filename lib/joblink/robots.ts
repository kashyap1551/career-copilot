// CR-56 B3: robots.txt for our user agent, by RFC 9309. Pure: the caller reads the file (through the guard) and gives its text. The product token is "CareerCopilot".

export const ROBOTS_TOKEN = "CareerCopilot";

type Rule = { allow: boolean; pattern: string };

function parse(text: string): { ours: Rule[] | null; star: Rule[] | null } {
  const groups: { agents: string[]; rules: Rule[] }[] = [];
  let current: { agents: string[]; rules: Rule[] } | null = null;
  let lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (key === "allow" || key === "disallow") {
      lastWasAgent = false;
      if (!current) continue; // a rule before any user-agent line belongs to no group
      if (value === "") continue; // an empty rule (also "Disallow:") changes nothing
      current.rules.push({ allow: key === "allow", pattern: value });
    } else {
      lastWasAgent = false;
    }
  }
  const token = ROBOTS_TOKEN.toLowerCase();
  const merge = (names: (a: string) => boolean): Rule[] | null => {
    const found = groups.filter((g) => g.agents.some(names));
    return found.length ? found.flatMap((g) => g.rules) : null;
  };
  return { ours: merge((a) => a === token), star: merge((a) => a === "*") };
}

function matchLength(pattern: string, path: string): number {
  const end = pattern.endsWith("$");
  const body = end ? pattern.slice(0, -1) : pattern;
  const re = new RegExp(`^${body.split("*").map((p) => p.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}${end ? "$" : ""}`);
  return re.test(path) ? body.length : -1;
}

// path is the request's path plus its query ("/jobs/1?x=2").
export function robotsAllows(text: string, path: string): boolean {
  const { ours, star } = parse(text);
  const rules = ours ?? star;
  if (!rules) return true;
  let best = -1;
  let allowed = true;
  for (const r of rules) {
    const len = matchLength(r.pattern, path);
    if (len < 0) continue;
    if (len > best || (len === best && r.allow)) {
      best = len;
      allowed = r.allow;
    }
  }
  return allowed;
}

// One read of a site's robots.txt an hour, kept in the server's memory only (nothing is written anywhere). A failed read is not kept.
const HOUR = 60 * 60 * 1000;
const MAX_SITES = 500;
export class RobotsCache {
  private readonly kept = new Map<string, { at: number; text: string }>();
  constructor(private readonly now: () => number = Date.now) {}
  size(): number {
    return this.kept.size;
  }
  async get(site: string, load: () => Promise<string>): Promise<string> {
    const hit = this.kept.get(site);
    if (hit && this.now() - hit.at < HOUR) return hit.text;
    const text = await load();
    if (this.kept.size >= MAX_SITES) this.kept.delete(this.kept.keys().next().value as string);
    this.kept.set(site, { at: this.now(), text });
    return text;
  }
}
