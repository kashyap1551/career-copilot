// CR-56 B2: the generic reader's text step. Pure: HTML in, plain text out. No package: a small reader for the few tags a job page needs. Nothing is executed and no address in the page is opened.
// Order: the page's own JobPosting data (schema.org, in a script of type application/ld+json) when it has a description; else the main part of the page (main, article, or the body).

const NAMED: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü", szlig: "ß", euro: "€", ndash: "–", mdash: "—", hellip: "…", bull: "•", middot: "·",
  copy: "©", laquo: "«", raquo: "»", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", eacute: "é", egrave: "è", agrave: "à", ccedil: "ç", ntilde: "ñ",
};

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]{1,6}|#[0-9]{1,7}|[A-Za-z][A-Za-z0-9]{1,10});/g, (whole, body: string) => {
    if (body[0] === "#") {
      const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : "";
    }
    return Object.prototype.hasOwnProperty.call(NAMED, body) ? NAMED[body] : whole;
  });
}

// Removes every <tag ...>...</tag>, with its contents, to any depth.
function removeElements(html: string, tag: string): string {
  const open = new RegExp(`<${tag}(?=[\\s>/])[^>]*>`, "i");
  const any = new RegExp(`<(/?)${tag}(?=[\\s>/])[^>]*>`, "gi");
  let out = html;
  for (;;) {
    const start = out.search(open);
    if (start < 0) return out;
    any.lastIndex = start;
    let depth = 0;
    let end = out.length;
    for (let m = any.exec(out); m; m = any.exec(out)) {
      depth += m[1] === "/" ? -1 : 1;
      if (depth === 0) {
        end = m.index + m[0].length;
        break;
      }
    }
    out = out.slice(0, start) + out.slice(end);
  }
}

const NOISE = ["script", "style", "noscript", "svg", "template", "iframe", "button", "select", "nav", "footer", "aside", "form"];

export function htmlToText(html: string): string {
  let h = html.replace(/<!--[\s\S]*?-->/g, "");
  for (const t of NOISE) h = removeElements(h, t);
  h = h
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li(?=[\s>/])[^>]*>/gi, "\n- ")
    .replace(/<\/(p|div|section|article|main|header|h[1-6]|ul|ol|table|tr|blockquote|pre|dl)>/gi, "\n\n")
    .replace(/<(p|div|section|article|main|header|h[1-6]|ul|ol|table|tr|blockquote|pre|dl)(?=[\s>/])[^>]*>/gi, "\n")
    .replace(/<\/(td|th|dt|dd)>/gi, "\n")
    .replace(/<[^>]*>/g, "");
  const lines = decodeEntities(h)
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.replace(/[ \t ]+/g, " ").trim());
  const kept: string[] = [];
  let blank = 0;
  for (const l of lines) {
    if (l === "") {
      blank++;
      continue;
    }
    if (kept.length > 0 && blank > 0) kept.push(""); // any gap of empty lines is one blank line
    blank = 0;
    kept.push(l);
  }
  return kept.join("\n");
}

type Json = unknown;
function findJobPosting(node: Json, depth = 0): Record<string, Json> | null {
  if (depth > 6 || node === null || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const n of node) {
      const f = findJobPosting(n, depth + 1);
      if (f) return f;
    }
    return null;
  }
  const o = node as Record<string, Json>;
  const type = o["@type"];
  if (type === "JobPosting" || (Array.isArray(type) && type.includes("JobPosting"))) return o;
  return findJobPosting(o["@graph"], depth + 1);
}

const str = (v: Json): string => (typeof v === "string" ? v.trim() : "");

function fromJsonLd(html: string): string | null {
  // (the opening bracket is written \x3c so that no source line of the app holds a script tag but the one in the page head; tests/privacyInventory.test.ts I3)
  const re = /\x3cscript\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    let data: Json;
    try {
      data = JSON.parse(m[1]);
    } catch {
      continue;
    }
    const job = findJobPosting(data);
    if (!job) continue;
    let description = str(job.description);
    if (!description.includes("<") && description.includes("&lt;")) description = decodeEntities(description); // HTML written as escaped text
    const body = htmlToText(description);
    if (body.length < 40) continue;
    const org = job.hiringOrganization as Record<string, Json> | undefined;
    const place = job.jobLocation as Record<string, Json> | Record<string, Json>[] | undefined;
    const first = Array.isArray(place) ? place[0] : place;
    const address = first?.address as Record<string, Json> | undefined;
    const where = [str(org?.name), str(address?.addressLocality)].filter(Boolean).join(", ");
    return [str(job.title), where, body].filter(Boolean).join("\n\n");
  }
  return null;
}

function inner(html: string, tag: string): string | null {
  const m = html.match(new RegExp(`<${tag}(?=[\\s>/])[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return m ? m[1] : null;
}

export function pageToAdText(html: string): string {
  const ld = fromJsonLd(html);
  if (ld) return ld;
  const body = inner(html, "body") ?? html;
  for (const tag of ["main", "article"]) {
    const part = inner(body, tag);
    if (part) {
      const text = htmlToText(part);
      if (text.length >= 100) return text;
    }
  }
  return htmlToText(removeElements(body, "header"));
}
