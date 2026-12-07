import { describe, expect, it } from "vitest";
import { htmlToText, pageToAdText } from "@/lib/joblink/extract";
import { looksLikeAd } from "@/lib/joblink/looksLikeAd";

// CR-56 B2 and B5: the generic reader's text step and the "is this a job ad" step, on INVENTED pages (no real ad). Expected texts are worked BY HAND from the markup below.

describe("CR-56 B2: htmlToText", () => {
  it("blocks become lines, list items get a dash, entities are decoded, spaces collapse", () => {
    const html = "<h1>Data Analyst (m/f/d)</h1><p>Exampleworks GmbH,   Berlin</p><h2>Your profile</h2><ul><li>2+ years of experience with SQL &amp; Excel</li><li>Fluent German (C1)</li></ul><p>We offer&nbsp;30 days of holiday.<br>Starts in&#32;January &#x26; later.</p>";
    expect(htmlToText(html)).toBe("Data Analyst (m/f/d)\n\nExampleworks GmbH, Berlin\n\nYour profile\n\n- 2+ years of experience with SQL & Excel\n- Fluent German (C1)\n\nWe offer 30 days of holiday.\nStarts in January & later.");
  });
  it("drops scripts, styles, comments and tags with their contents; keeps text order", () => {
    expect(htmlToText("<p>One</p><script>var x = '<p>no</p>';</script><style>p{color:red}</style><!-- <p>hidden</p> --><noscript>Turn on scripts</noscript><svg><title>icon</title></svg><p>Two</p>")).toBe("One\n\nTwo");
  });
  it("decodes German letters and typographic entities, and leaves an unknown entity alone", () => {
    expect(htmlToText("<p>Gesch&auml;ftsf&uuml;hrer &ndash; Stra&szlig;e &euro;50 &unknownthing; &#x41;</p>")).toBe("Geschäftsführer – Straße €50 &unknownthing; A");
  });
  it("a nested removable tag is removed whole", () => {
    expect(htmlToText("<p>A</p><nav>menu<nav>inner</nav>more menu</nav><p>B</p>")).toBe("A\n\nB");
  });
  it("text that looks like a tag in a script is not text", () => {
    expect(htmlToText("<script>document.write('<h1>x</h1>')</script><p>ok</p>")).toBe("ok");
  });
});

const PAGE = `<!doctype html><html><head><title>Data Analyst - Exampleworks</title><style>.x{}</style><script>var a=1;</script></head>
<body><nav><a href="/">Home</a><a href="/jobs">Jobs</a></nav>
<header>Exampleworks Careers</header>
<main><h1>Data Analyst (m/f/d)</h1><p>Exampleworks GmbH, Berlin</p><h2>Your profile</h2><ul><li>2+ years of experience with SQL &amp; Excel</li><li>Fluent German (C1)</li><li>Reporting for non-technical readers</li></ul><h2>Your tasks</h2><ul><li>Build weekly reports</li><li>Keep the data clean</li></ul><p>We offer&nbsp;30 days of holiday and a team that shares what it learns.</p></main>
<footer>Imprint Privacy Cookies</footer><script>track()</script></body></html>`;

const LD = (description: string) =>
  `<html><head><script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "JobPosting", title: "Warehouse Lead", description, hiringOrganization: { "@type": "Organization", name: "Sample Logistics GmbH" }, jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: "Hamburg" } } })}</script></head><body><div id="app"></div></body></html>`;

describe("CR-56 B2: pageToAdText", () => {
  it("reads the main part and leaves the menu, header, footer and scripts out", () => {
    expect(pageToAdText(PAGE)).toBe(
      "Data Analyst (m/f/d)\n\nExampleworks GmbH, Berlin\n\nYour profile\n\n- 2+ years of experience with SQL & Excel\n- Fluent German (C1)\n- Reporting for non-technical readers\n\nYour tasks\n\n- Build weekly reports\n- Keep the data clean\n\nWe offer 30 days of holiday and a team that shares what it learns.",
    );
  });
  it("prefers the page's own JobPosting data (an app page has no text in its body)", () => {
    const description = "&lt;p&gt;Lead a team of eight people in the warehouse.&lt;/p&gt;&lt;h3&gt;Requirements&lt;/h3&gt;&lt;ul&gt;&lt;li&gt;3 years in logistics&lt;/li&gt;&lt;li&gt;Forklift licence&lt;/li&gt;&lt;/ul&gt;";
    expect(pageToAdText(LD(description))).toBe("Warehouse Lead\n\nSample Logistics GmbH, Hamburg\n\nLead a team of eight people in the warehouse.\n\nRequirements\n\n- 3 years in logistics\n- Forklift licence");
  });
  it("a JobPosting description that is plain HTML works the same", () => {
    expect(pageToAdText(LD("<p>Lead a team of eight people in the warehouse every day.</p><ul><li>3 years in logistics</li></ul>"))).toBe("Warehouse Lead\n\nSample Logistics GmbH, Hamburg\n\nLead a team of eight people in the warehouse every day.\n\n- 3 years in logistics");
  });
  it("a JobPosting inside @graph or a list is found", () => {
    const inner = { "@type": ["Thing", "JobPosting"], title: "Cook", description: "<p>Cook for forty guests a day in a small kitchen, five days a week.</p>" };
    const graph = `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [{ "@type": "WebSite" }, inner] })}</script>`;
    expect(pageToAdText(graph)).toBe("Cook\n\nCook for forty guests a day in a small kitchen, five days a week.");
    const list = `<script type="application/ld+json">${JSON.stringify([{ "@type": "Organization" }, inner])}</script>`;
    expect(pageToAdText(list)).toBe("Cook\n\nCook for forty guests a day in a small kitchen, five days a week.");
  });
  it("a broken JSON-LD block is skipped and the page text is read", () => {
    const html = `<script type="application/ld+json">{not json</script><main><p>${"Text of the page that is long enough to be kept as the main part. ".repeat(3)}</p></main>`;
    expect(pageToAdText(html)).toBe("Text of the page that is long enough to be kept as the main part. ".repeat(3).trim());
  });
  it("a page with no main or article is read from the body, minus the menu, header and footer", () => {
    const html = "<body><header>Site name</header><nav>Home</nav><div><h1>Cook</h1><p>Cook for forty guests a day in a small kitchen, five days a week.</p></div><footer>Imprint</footer></body>";
    expect(pageToAdText(html)).toBe("Cook\n\nCook for forty guests a day in a small kitchen, five days a week.");
  });
  it("a main part that is only a few words falls back to the body", () => {
    const html = "<body><main><p>Menu</p></main><div><p>Cook for forty guests a day in a small kitchen, five days a week, and keep the kitchen clean and the stock in order.</p></div></body>";
    expect(pageToAdText(html)).toContain("Cook for forty guests");
  });
});

describe("CR-56 B5: looksLikeAd", () => {
  const long = (cue: string) => `Cook\n\nWe are a small restaurant in Leipzig and we need someone who likes to cook for forty guests a day. The kitchen is small and the team is friendly, and every guest gets a fresh plate, so the work is steady and the days go fast. We cook with local food and change the menu with the seasons.\n\n${cue}\n\nYou work five days a week.`;
  it("too short is not an ad", () => {
    expect(looksLikeAd("Cook\n\nRequirements\n- Experience")).toBe(false);
    expect(looksLikeAd("")).toBe(false);
  });
  it("long enough, with a requirements cue in English or German, is an ad", () => {
    for (const cue of ["Requirements\n- Two years in a kitchen", "Your profile\n- Two years in a kitchen", "What you bring\n- Two years in a kitchen", "Qualifications: two years in a kitchen", "Anforderungen\n- Zwei Jahre Küche", "Dein Profil\n- Zwei Jahre Küche", "Was Sie mitbringen\n- Zwei Jahre Küche", "Voraussetzungen: zwei Jahre Küche", "Must have: two years in a kitchen"]) {
      expect(looksLikeAd(long(cue)), cue).toBe(true);
    }
  });
  it("three or more list lines count as requirements even with no heading", () => {
    expect(looksLikeAd(long("- Two years in a kitchen\n- Food hygiene card\n- Early mornings"))).toBe(true);
  });
  it("long text with no requirement cue and no list is not an ad (a cookie notice, a news page)", () => {
    expect(looksLikeAd(long("We use cookies to make this site better and to count visits, and you can change your choice at any time."))).toBe(false);
  });
  it("two list lines are not enough", () => {
    expect(looksLikeAd(long("- Two years in a kitchen\n- Early mornings"))).toBe(false);
  });
  it("text longer than the ad box allows is not an ad", () => {
    expect(looksLikeAd(`Requirements\n${"- A line of an endless page.\n".repeat(1000)}`)).toBe(false);
  });
});
