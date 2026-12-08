import { htmlToText } from "./extract";

// CR-56 B1: the job platforms whose own documentation shows a public read of ONE job with no key, and nothing else. Read by Claude Code on 2026-12-07 (the quotes are in docs/DECISIONS.md and the CR-56 report):
//   Greenhouse: docs.greenhouse.io/job-board.html: "GET https://boards-api.greenhouse.io/v1/boards/{board_token}/jobs/{job_id}"; "Only the application submission endpoint ... requires Basic Auth."
//   Lever: github.com/lever/postings-api: "GET /v0/postings/SITE/POSTING-ID", global and EU hosts; a key is named only for the POST (apply) endpoint.
// Ashby (whole board only), Workable (account list only), SmartRecruiters and Recruitee (a key or token is required) and Personio (company-wide feed; its docs page did not load) have NO adapter: their links are read as a generic page.
// The address of a documented API is built from the link's own parts, each checked against a strict pattern, so a link can never choose the API's host or path.

export type Adapter = { provider: "greenhouse" | "lever"; apiUrl: string; parse: (json: unknown) => string | null };

const TOKEN = /^[A-Za-z0-9_-]{1,100}$/;
const NUMERIC_ID = /^[0-9]{1,20}$/;
const UUID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

const obj = (v: unknown): Record<string, unknown> | null => (v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const text = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

function greenhouse(url: URL): Adapter | null {
  if (url.hostname !== "boards.greenhouse.io" && url.hostname !== "job-boards.greenhouse.io") return null;
  const m = url.pathname.match(/^\/([^/]+)\/jobs\/([^/]+)\/?$/);
  if (!m || !TOKEN.test(m[1]) || !NUMERIC_ID.test(m[2])) return null;
  return {
    provider: "greenhouse",
    apiUrl: `https://boards-api.greenhouse.io/v1/boards/${m[1]}/jobs/${m[2]}`,
    parse(json) {
      const o = obj(json);
      if (!o) return null;
      let content = text(o.content); // HTML, written as escaped text
      if (!content.includes("<") && content.includes("&lt;")) content = content.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
      const body = htmlToText(content);
      if (body === "") return null;
      const place = text(obj(o.location)?.name);
      return [text(o.title), place, body].filter(Boolean).join("\n\n");
    },
  };
}

function lever(url: URL): Adapter | null {
  const api = url.hostname === "jobs.lever.co" ? "api.lever.co" : url.hostname === "jobs.eu.lever.co" ? "api.eu.lever.co" : null;
  if (!api) return null;
  const m = url.pathname.match(/^\/([^/]+)\/([^/]+)(?:\/apply)?\/?$/);
  if (!m || !TOKEN.test(m[1]) || !UUID.test(m[2])) return null;
  return {
    provider: "lever",
    apiUrl: `https://${api}/v0/postings/${m[1]}/${m[2]}`,
    parse(json) {
      const o = obj(json);
      if (!o) return null;
      const parts: string[] = [text(o.text)];
      const plain = text(o.descriptionPlain) || htmlToText(text(o.description));
      if (plain) parts.push(plain);
      if (Array.isArray(o.lists)) {
        for (const item of o.lists) {
          const l = obj(item);
          if (!l) continue;
          const heading = text(l.text);
          const body = htmlToText(text(l.content));
          if (heading || body) parts.push([heading, body].filter(Boolean).join("\n\n"));
        }
      }
      const more = text(o.additionalPlain) || htmlToText(text(o.additional));
      if (more) parts.push(more);
      const out = parts.filter(Boolean).join("\n\n");
      return parts.length > 1 ? out : null;
    },
  };
}

export function matchAdapter(url: URL): Adapter | null {
  return greenhouse(url) ?? lever(url);
}
