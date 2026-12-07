import type { Resolved, Transport, TransportRequest, TransportResponse } from "@/lib/joblink/guardedGet";

// CR-56 B: INVENTED jobs and a stand-in transport for the tests of the link reader. No real ad, no real person, no network. The same sentences are used to build each page and to work out, BY HAND, the text
// the reader must give back.

export const P1 = "We are a small restaurant in Leipzig and we need someone who likes to cook for forty guests a day. The kitchen is small and the team is friendly, and every guest gets a fresh plate.";
export const REQS = ["Two years in a kitchen", "Food hygiene card", "Early mornings"];
export const OFFER = "We offer thirty days of holiday and a meal on every shift.";

export const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Greenhouse's single-job answer, as the docs describe it: title, location, and the content as HTML written as escaped text.
export const GREENHOUSE_JOB = {
  id: 4012345,
  title: "Line Cook",
  location: { name: "Leipzig" },
  content: escapeHtml(`<p>${P1}</p><h3>Requirements</h3><ul>${REQS.map((r) => `<li>${r}</li>`).join("")}</ul><p>${OFFER}</p>`),
};
export const GREENHOUSE_TEXT = `Line Cook\n\nLeipzig\n\n${P1}\n\nRequirements\n\n${REQS.map((r) => `- ${r}`).join("\n")}\n\n${OFFER}`;

// Lever's single-posting answer: the title is `text`; the plain description; extra lists as { text, content: HTML list items }; the closing section.
export const LEVER_JOB = {
  id: "0a1b2c3d-1111-2222-3333-444455556666",
  text: "Line Cook",
  descriptionPlain: P1,
  lists: [{ text: "Requirements", content: REQS.map((r) => `<li>${r}</li>`).join("") }],
  additionalPlain: OFFER,
};
export const LEVER_TEXT = `Line Cook\n\n${P1}\n\nRequirements\n\n${REQS.map((r) => `- ${r}`).join("\n")}\n\n${OFFER}`;

export const PAGE_HTML = `<!doctype html><html><head><title>Line Cook</title><script>var a=1;</script></head><body><nav><a href="/">Home</a></nav><main><h1>Line Cook</h1><p>${P1}</p><h2>Requirements</h2><ul>${REQS.map((r) => `<li>${r}</li>`).join("")}</ul><p>${OFFER}</p></main><footer>Imprint</footer></body></html>`;
export const PAGE_TEXT = `Line Cook\n\n${P1}\n\nRequirements\n\n${REQS.map((r) => `- ${r}`).join("\n")}\n\n${OFFER}`;
export const NEWS_HTML = `<html><body><main><h1>Our cookies</h1><p>${"We use cookies to make this site better and to count visits, and you can change your choice at any time in the settings of your browser. ".repeat(3)}</p></main></body></html>`;

export const PUBLIC: Resolved[] = [{ address: "93.184.216.34", family: 4 }];
export type Answer = Partial<TransportResponse>;
export const html = (body: string): Answer => ({ status: 200, headers: { "content-type": "text/html; charset=utf-8" }, body: Buffer.from(body) });
export const json = (v: unknown): Answer => ({ status: 200, headers: { "content-type": "application/json" }, body: Buffer.from(JSON.stringify(v)) });
export const plain = (body: string): Answer => ({ status: 200, headers: { "content-type": "text/plain" }, body: Buffer.from(body) });
export const status = (code: number): Answer => ({ status: code, headers: { "content-type": "text/html" }, body: Buffer.from("x") });
export const redirectTo = (to: string): Answer => ({ status: 302, headers: { location: to }, body: Buffer.alloc(0) });

// answers: "host/path" (path plus query) -> what the stand-in server sends. A name or path with no entry is a 404 page.
export function world(answers: Record<string, Answer>) {
  const lookups: string[] = [];
  const requests: string[] = [];
  const transport: Transport = {
    async lookup(host) {
      lookups.push(host);
      return PUBLIC;
    },
    async request(req: TransportRequest) {
      const key = `${req.url.hostname}${req.url.pathname}${req.url.search}`;
      requests.push(`${req.url.protocol}//${key}`);
      return { status: 404, headers: { "content-type": "text/html" }, body: Buffer.from("not here"), ...(answers[key] ?? {}) };
    },
  };
  return { transport, lookups, requests };
}
