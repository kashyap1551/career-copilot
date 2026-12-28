// CR-145 and CR-146: the jobs of a CV, read by plain code from its lines: what stands under a line with dates, in the part about work. A word list and date patterns, not understanding: where the layout
// is not clear it says so (no job, or no period), and the callers then change nothing. Pure: no AI, no network.

export type JobLine = { id: string; text: string };
export type Period = { from: number; to: number; fromWords: string; toWords: string }; // months counted as year x 12 + month, both ends inside
export type Job = {
  lines: JobLine[]; // the title lines, the line with the dates and what stands under them
  dated: JobLine;
  duties: JobLine[]; // what stands under the dates
  period: Period | null; // null: bare years or one date only, so how long is not known
  end: number; // the month it ends, for "which is the newest"; known for bare years too
};

const bare = (line: string) => line.toLowerCase().replace(/[:\s]+$/, "").trim();
const WORK = new Set(
  ["experience", "work experience", "professional experience", "relevant experience", "employment", "employment history", "work history", "career", "career history", "berufliche stationen", "berufliche laufbahn", "internships", "berufserfahrung", "berufliche erfahrung", "beruflicher werdegang", "werdegang", "praktika", "praktische erfahrung", "berufspraxis"],
);
// Parts that are not work. Only known words end the part about work: a company or a title written in capitals must not end it, or jobs under it would go uncounted.
const OTHER = new Set(
  [
    "education", "ausbildung", "studium", "bildungsweg", "schulbildung", "weiterbildung", "fortbildung", "courses", "training", "further training", "qualifications", "certifications", "certificates", "zertifikate",
    "projects", "projekte", "product work", "writing", "publications", "awards", "volunteering", "ehrenamt", "profile", "profil", "summary", "about", "about me", "interests", "interessen", "hobbies", "hobbys",
    "skills", "core skills", "key skills", "technical skills", "computer skills", "skills and tools", "competencies", "tools", "tech stack", "kenntnisse", "it-kenntnisse", "edv-kenntnisse", "fähigkeiten",
    "languages", "sprachen", "sprachkenntnisse", "references", "referenzen", "additional information", "sonstiges",
  ],
);
const LEARNING = new Set(["education", "ausbildung", "studium", "bildungsweg", "schulbildung", "weiterbildung", "fortbildung", "courses", "training", "further training", "qualifications", "certifications", "certificates", "zertifikate"]);
export const isWorkHeading = (line: string) => WORK.has(bare(line));
const heading = (line: string) => isWorkHeading(line) || OTHER.has(bare(line));

// The part of the CV each line stands in: the heading's words in lower case, or "" before the first heading.
export function partsOf(lines: JobLine[]): Map<string, string> {
  let part = "";
  return new Map(
    lines.map((l) => {
      if (heading(l.text)) part = bare(l.text);
      return [l.id, part];
    }),
  );
}

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, januar: 1, feb: 2, february: 2, februar: 2, mar: 3, march: 3, mär: 3, märz: 3, maerz: 3, apr: 4, april: 4, may: 5, mai: 5, jun: 6, june: 6, juni: 6,
  jul: 7, july: 7, juli: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9, oct: 10, october: 10, okt: 10, oktober: 10, nov: 11, november: 11, dec: 12, december: 12, dez: 12, dezember: 12,
};
const NAMES = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join("|");
// a month and a year: "Mar 2024", "März 2024", "03/2024", "03.2024", "01.03.2024"
const POINT = String.raw`(?:(?:${NAMES})\.?\s+|(?:\d{1,2}\.)?(?:0?[1-9]|1[0-2])\s?[./]\s?)(?:19|20)\d{2}`;
const NOW = String.raw`(?:present|now|today|current|ongoing|heute|jetzt|aktuell|laufend|date)`;
const RANGE = new RegExp(String.raw`(?<![\p{L}\d./])(${POINT})\s*(?:-|–|—|to|bis|until)\s*(?:(?:to|zu)\s+)?(${POINT}|${NOW})(?![\p{L}\d])`, "iu");
const SINCE = new RegExp(String.raw`(?<![\p{L}])(?:since|seit|ab)\s+(${POINT})(?![\p{L}\d])`, "iu");
// bare years or one date: a job of unknown length
const YEARS = /(?<![\d./])(?:19|20)\d{2}\s*(?:-|–|—|to|bis)\s*(?:(?:19|20)\d{2}|present|now|today|current|heute|jetzt|aktuell)(?![\p{L}\d])|(?<![\p{L}])(?:since|seit)\s+(?:19|20)\d{2}/iu;
const ONE_DATE = /(?:[,|(–—-]\s*|^)(?:(?:\p{L}{3,9})\.?\s+|(?:\d{1,2}[./]))?(?:19|20)\d{2}\)?\s*$/u;
// "2024 Software Intern, ...": a year first, then the job
const LEADING = new RegExp(String.raw`^\s*(?:(?:${NAMES})\.?\s+|\d{1,2}[./])?(?:19|20)\d{2}\s+\p{Lu}`, "iu");
const BULLET = /^\s*([•·▪◦‣*–—]|-\s)/;

function month(words: string): number {
  const year = Number(words.slice(-4));
  const name = /^\p{L}+/u.exec(words.trim());
  if (name) return year * 12 + MONTHS[name[0].toLowerCase()];
  const numbers = words.slice(0, -4).match(/\d{1,2}/g)!;
  return year * 12 + Number(numbers.at(-1));
}

const today = (now: Date) => now.getUTCFullYear() * 12 + now.getUTCMonth() + 1;

// what the dates of one line say: a period, a job of unknown length (null period), or no dates at all
function datesOf(text: string, now: Date): { period: Period | null; end: number } | null {
  const range = RANGE.exec(text);
  const since = range ? null : SINCE.exec(text);
  if (range || since) {
    const fromWords = (range ?? since)![1];
    const toRaw = range ? range[2] : "";
    const running = !range || new RegExp(`^${NOW}$`, "iu").test(toRaw);
    const from = month(fromWords);
    const to = running ? today(now) : Math.min(month(toRaw), today(now));
    if (to < from) return { period: null, end: to };
    return { period: { from, to, fromWords, toWords: running ? "today" : toRaw }, end: to };
  }
  if (!YEARS.test(text) && !ONE_DATE.test(text) && !LEADING.test(text)) return null;
  const years = (text.match(/(?:19|20)\d{2}/g) ?? []).map(Number);
  const running = /present|now|today|current|heute|jetzt|aktuell|since|seit/iu.test(text);
  return { period: null, end: running ? today(now) : Math.max(...years) * 12 + 12 };
}

const titleLike = (text: string) => !BULLET.test(text) && !/[.!?]$/.test(text) && text.trim().split(/\s+/).length <= 12;

// a line that gives a stretch of time (a period, or bare years from and to)
export const hasSpan = (text: string) => RANGE.test(text) || SINCE.test(text) || YEARS.test(text);

// a time away from work, written like a job: its months are not work ("parental leave cover" is a job)
const PAUSE = /^\s*(?:career break|parental leave|maternity leave|paternity leave|sabbatical|unemployed|job ?search|elternzeit|mutterschutz|arbeitslos|arbeitssuchend|auszeit)(?![\p{L}])(?!\s*(?:cover|vertretung))/iu;
export const isPause = (job: Job) => PAUSE.test(job.lines[0].text);

// CR-146, for keeping lines, where reading a job too many costs nothing: every line with a date or a span of years, outside the parts about learning, and what stands under it up to the next one or a heading
export function datedBlocks(lines: JobLine[], now: Date): Job[] {
  const part = partsOf(lines);
  const jobs: Job[] = [];
  let open: Job | null = null;
  for (const l of lines) {
    const dates = BULLET.test(l.text) || LEARNING.has(part.get(l.id) ?? "") ? null : datesOf(l.text, now);
    if (heading(l.text)) open = null;
    else if (dates) {
      open = { lines: [l], dated: l, duties: [], period: dates.period, end: dates.end };
      jobs.push(open);
    } else if (open) {
      open.lines.push(l);
      open.duties.push(l);
    }
  }
  return jobs;
}

// null: no part about work, or a layout this cannot read
export function cvJobs(lines: JobLine[], now: Date): Job[] | null {
  const jobs: Job[] = [];
  let found = false;
  for (let i = 0; i < lines.length; i++) {
    if (!isWorkHeading(lines[i].text)) continue;
    let end = i + 1;
    while (end < lines.length && !heading(lines[end].text)) end++;
    const part = lines.slice(i + 1, end);
    i = end - 1;
    if (part.length === 0) continue;
    found = true;
    const dated = part.map((l, at) => ({ at, dates: BULLET.test(l.text) ? null : datesOf(l.text, now) })).filter((d) => d.dates !== null);
    if (dated.length === 0) return null;
    // how many title lines stand above a job's dates: as many as above the first one's
    const above = dated[0].at;
    if (above > 2) return null;
    for (const [n, d] of dated.entries()) {
      const start = d.at - above;
      const previous = n === 0 ? -1 : dated[n - 1].at;
      if (start <= previous || !part.slice(start, d.at).every((l) => titleLike(l.text))) return null;
      const next = dated[n + 1] ? dated[n + 1].at - above : part.length;
      // dates with no word of their own and nothing under them: a column of dates read apart from its jobs, so what belongs to which is not known
      if (above === 0 && next === d.at + 1 && !/\p{L}{2,}/u.test(part[d.at].text.replace(RANGE, "").replace(SINCE, "").replace(YEARS, ""))) return null;
      jobs.push({ lines: part.slice(start, next), dated: part[d.at], duties: part.slice(d.at + 1, next), period: d.dates!.period, end: d.dates!.end });
    }
  }
  return found ? jobs : null;
}

// the months these periods cover, a month shared by two counted once
export function monthsCovered(periods: Period[]): number {
  let total = 0;
  let last = -Infinity;
  for (const p of [...periods].sort((a, b) => a.from - b.from)) {
    if (p.to <= last) continue;
    total += p.to - Math.max(p.from, last + 1) + 1;
    last = p.to;
  }
  return total;
}
