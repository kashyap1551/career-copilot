import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import PrivacyOff from "@/app/privacy/page";
import PrivacyOn, { ensureStatic, metadata } from "@/app/privacy/v2/page";
import { LINK_READ_PRIVACY } from "@/lib/joblink/messages";
import { FACTS, V1_ONLY_FACT_IDS, V2_SOURCES } from "@/lib/privacy/facts";
import * as v1 from "@/lib/privacy/messages";
import * as v2 from "@/lib/privacy/messagesV2";
import { config, proxy } from "@/proxy";

// CR-62 B: /privacy follows the switch V2_ENABLED. Written before the page.
// The owner's approved sentences (2026-12-08), copied from docs/v2/DRAFT-SENTENCES.md, "For /privacy at go-live". A change to one needs the owner's approval again.
// tests/v2live/privacy-off.txt is the text of the page that is live today, taken from the files as they are on main, before this round changed anything: one line for each heading, paragraph and link.

const APPROVED: Record<string, string> = {
  P1: "A CV file you choose is read on your device. When you press “Check my fit”, your numbered CV lines and the whole job ad go to our server, and from there to OpenRouter, which passes them to a company that runs the AI model (Claude Sonnet 5.5).",
  P2: "Before that, an automatic check takes email addresses, most phone numbers and some web links out of your CV lines. It can miss some formats, and it does not remove your name or address. Our server checks the lines again and refuses them if it still finds one. The job ad is not cleaned: an email address or phone number in it is sent as it is.",
  P3: "One check asks the AI four times: twice to read your CV lines (once for what you have done, once for where you are, when you are available and any work permit your CV states), once to read the ad, and once to compare the ad's requirements with your CV lines.",
  P4: "Every one of these requests asks OpenRouter for no data collection and for Zero Data Retention.",
  P5: "If an answer comes back in the wrong form, our server asks that step once more, with the same text and the first answer, unless that could take the check past its limit. After an error or a busy answer it does not ask again by itself.",
  P6: "Our server code keeps nothing from a check: no database, no file, no cache. The result is shown on the screen and is not saved.",
  P7: "Each time our server asks the AI, it logs one short line: which step it was, which model, which version of our instructions, whether it worked and any error number, how long it took, the amount of text sent and received (counted in tokens), whether it had to ask twice, and the check's total so far.",
  P7b: "For each check it also logs one short line: the number of steps, the tokens and an estimated cost, or what went wrong.",
  P7c: "These lines never hold your CV, the job ad, a name, a quote, your access code or your IP address.",
  P7d: "Our host, Vercel, keeps these logs for 1 hour on the plan we use.",
  P8: "Each running copy of our server answers at most 20 checks a day (the day starts at midnight UTC), so the site as a whole can answer more. A check that fails still counts.",
  P9: "Two services receive your text from us: Vercel hosts our server, which receives it first, and OpenRouter passes it to the company that runs the AI model.",
  P10: "Before each step our server estimates the most that step could use. If that could take one check past 40,000 tokens (a token is a small piece of text), the check stops there, says so and shows no result. What was already sent stays sent.",
  J1: "If you paste a link, our server opens that page to read the ad. It does not store the link or the page. The job site sees our server's request, not your address.",
  J2: "Nothing is opened until you press “Read this link”. The text we read comes back into the box for you to check and change. It goes to the AI only if you then press “Check my fit”.",
  J3: "Our request says it comes from “CareerCopilot-LinkReader” and carries no cookie and no login.",
  J4: "Before opening a web page, our server reads the site's rules for automatic readers (robots.txt) and does not open a page they close. For Greenhouse and Lever links it asks their public job service instead.",
  J5: "We do not open links to LinkedIn, Indeed, Glassdoor, StepStone, XING or Monster.",
  J6: "Our server keeps a site's robots.txt, under the site's name, in its memory for a while (up to 500 sites). It logs nothing about a link.",
  J7: "Each running copy of our server reads at most 100 links a day, so the site as a whole can read more.",
};

// HAND-WORKED: the page with the switch on, top to bottom. The two headings of CR-62 are DRAFT; the others are version 1's approved ones. "U..." is a fact of lib/privacy/facts.ts, shown with its source and date.
const ON = [
  "Privacy",
  "What leaves your browser, and when", "P1", "P2", "P3", "P4", "P5", "CLAIM_C21", "CLAIM_C22",
  "Who processes your text", "P9", "U4a", "U4b", "U4c", "U5", "U9",
  "What is stored, and where", "P6", "CLAIM_C4", "CLAIM_C20", "CLAIM_C5", "CLAIM_C18", "CLAIM_C10",
  "The limits of a check", "P8", "P10",
  "What is logged", "P7", "P7b", "P7c", "P7d",
  "Reading a job link", "J1", "J2", "J3", "J4", "J5", "J6", "J7",
  "Cookies and analytics", "CLAIM_C7", "U6",
  "Your controls", "CLAIM_C9",
  "The demo", "CLAIM_C8",
  "Back to the app", "Try the demo with invented data",
];
// The sentences that stop being true when "/" is version 2 (the drafts file's list).
const GONE = ["CLAIM_C1", "CLAIM_C2", "CLAIM_C3A", "CLAIM_C3B", "CLAIM_C13", "CLAIM_C15", "CLAIM_C17", "CLAIM_C19", "CLAIM_C6", "CLAIM_C16", "PROCESSORS_INTRO"] as const;

const textOf = (page: () => React.ReactNode): string =>
  renderToStaticMarkup(createElement(page))
    .replace(/<\/(h1|h2|p|li|a)>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&");

const expand = (token: string): string[] => {
  if (token in APPROVED) return [APPROVED[token]];
  if (token.startsWith("CLAIM_")) return [(v1 as unknown as Record<string, string>)[token]];
  const fact = FACTS.find((f) => f.id === token);
  if (fact && fact.status === "confirmed") return [fact.words, `Source: ${fact.source}. Checked on: ${fact.date}.`];
  return [token];
};

const at = (path: string) => new Request(`http://localhost:3000${path}`);
afterEach(() => vi.unstubAllEnvs());

describe("CR-62 B: the switch chooses the privacy page", () => {
  it("PV1: off: /privacy goes on as it was", () => {
    for (const value of ["", "false", "yes"]) {
      vi.stubEnv("V2_ENABLED", value);
      const res = proxy(at("/privacy"));
      expect(res.headers.get("x-middleware-next"), value).toBe("1");
      expect(res.headers.get("x-middleware-rewrite"), value).toBeNull();
    }
  });
  it("PV2: on: /privacy shows version 2's page under the same address", () => {
    vi.stubEnv("V2_ENABLED", "true");
    expect(proxy(at("/privacy")).headers.get("x-middleware-rewrite")).toBe("http://localhost:3000/privacy/v2");
  });
  it("PV3: version 2's own address is never shown to a visitor: it leads to /privacy, with the switch off and on", () => {
    for (const value of ["", "true"]) {
      vi.stubEnv("V2_ENABLED", value);
      const res = proxy(at("/privacy/v2"));
      expect(res.status, value).toBe(307);
      expect(res.headers.get("location"), value).toBe("http://localhost:3000/privacy");
    }
    expect(config.matcher).toContain("/privacy/v2");
  });
});

describe("CR-62 B: the switch off", () => {
  it("PV4: word for word the page that is live today", () => {
    expect(textOf(PrivacyOff)).toBe(readFileSync(join(process.cwd(), "tests/v2live/privacy-off.txt"), "utf8"));
  });
});

describe("CR-62 B: the switch on", () => {
  it("PV5: the whole page, in order", () => {
    expect(textOf(PrivacyOn).split("\n").filter(Boolean)).toEqual(ON.flatMap(expand));
  });
  it("PV6: every approved sentence is there once, word for word", () => {
    const text = textOf(PrivacyOn);
    expect(Object.keys(APPROVED)).toHaveLength(20);
    for (const [id, sentence] of Object.entries(APPROVED)) expect(text.split(sentence).length - 1, id).toBe(1);
  });
  it("PV7: no sentence that stopped being true is there, and nothing names version 1's AI service or buttons", () => {
    const text = textOf(PrivacyOn);
    for (const name of GONE) expect(text.includes(v1[name]), name).toBe(false);
    expect([...V1_ONLY_FACT_IDS]).toEqual(["U1", "U2a", "U2b", "U3", "U3b"]);
    for (const f of FACTS.filter((f) => V1_ONLY_FACT_IDS.includes(f.id))) expect(text.includes(f.words), f.id).toBe(false);
    expect(text).not.toMatch(/Groq|Send for reading|Read this ad|CV bullets|interview pack/i);
  });
  it("PV8: the constants are the approved words; the job link's first sentence is the one under the ad box", () => {
    const named = Object.fromEntries(Object.keys(APPROVED).map((id) => [id, (v2 as unknown as Record<string, string>)[`V2_${id.toUpperCase()}`]]));
    expect(named).toEqual(APPROVED);
    expect(v2.V2_J1).toBe(LINK_READ_PRIVACY);
    expect([v2.V2_HEADING_LIMITS, v2.V2_HEADING_LINK]).toEqual(["The limits of a check", "Reading a job link"]);
    expect(v2.V2_WORDING_APPROVED_ON).toBe("2026-12-08");
    expect(Object.keys(v2)).toHaveLength(23); // 20 sentences, 2 headings, the date
  });
  it("PV9: static like version 1's page, with no word typed in it", () => {
    expect(ensureStatic).toBe("navigation");
    expect(metadata).toEqual({ title: v1.PRIVACY_TITLE, description: v1.PRIVACY_DESCRIPTION });
    const src = readFileSync(join(process.cwd(), "app/privacy/v2/page.tsx"), "utf8")
      .split("\n")
      .filter((l) => !l.trim().startsWith("//"))
      .join("\n");
    for (const w of ['"use client"', "fetch(", "cookies(", "headers(", "useEffect", "useState", "new Date", "process.env", "sessionStorage", "localStorage", "indexedDB"]) expect(src.includes(w), w).toBe(false);
    expect([...src.matchAll(/>([^<>{}]*)</g)].map((m) => m[1]).filter((t) => /[A-Za-z]/.test(t))).toEqual([]);
  });
  it("PV10: the new words keep the old rule: no legal claim", () => {
    const words = /GDPR|DSGVO|compliant|compliance|lawful|certified|guarantee|legally|secure|consent/i;
    for (const [name, value] of Object.entries(v2)) expect(words.test(String(value)), name).toBe(false);
  });
});

describe("CR-62 B5: what each version 2 sentence rests on (lib/privacy/facts.ts, for us, not the page)", () => {
  it("SR1: every sentence has a source with a date, and every code file named is there", () => {
    const covered = new Set(V2_SOURCES.flatMap((s) => s.sentences));
    expect([...covered].sort()).toEqual(Object.keys(APPROVED).sort());
    for (const s of V2_SOURCES) {
      expect(s.date, s.source).toMatch(/^2026-\d{2}-\d{2}$/);
      if (s.kind === "code") for (const file of s.source.split(", ")) expect(existsSync(join(process.cwd(), file)), file).toBe(true);
      if (s.kind === "quoted") expect(s.words?.length, s.source).toBeGreaterThan(20);
    }
  });
  it("SR2: Zero Data Retention and data collection are quoted from OpenRouter's own documentation", () => {
    const quoted = V2_SOURCES.filter((s) => s.kind === "quoted" && s.source.startsWith("OpenRouter documentation"));
    expect(quoted.every((s) => s.sentences.includes("P4") && s.date === "2026-12-08")).toBe(true);
    const words = quoted.map((s) => s.words).join(" ");
    expect(words).toContain("use only providers which do not collect user data");
    expect(words).toContain("are also eligible unless your privacy settings or guardrail are set to ZDR only");
  });
});
