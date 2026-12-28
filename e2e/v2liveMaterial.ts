import { runLiveCheck } from "../lib/v2/live/pipeline";
import { AD_READ, AD_TEXT, CV_LINES, MATCH_ANSWER, standIn, type Script } from "../tests/v2live/standIns";

// CR-54 part C: the report of the live check in the browser test. It is made by the REAL pipeline (lib/v2/live/pipeline.ts: the checks, the code rules, the verdict) from a stand-in for the AI service; the
// CV and the ad are invented. Nothing reaches a network.
export const LIVE_CV = CV_LINES.join("\n");
export const LIVE_AD = AD_TEXT;
export const LIVE_LINES = CV_LINES;

export async function liveReport(script: Script = {}, adText = AD_TEXT) {
  const { generate } = standIn({ script });
  return (await runLiveCheck({ lines: CV_LINES, adText }, { generate, modelId: "anthropic/claude-sonnet-5.5", now: new Date("2026-12-08T10:00:00Z") })).report;
}

// CR-65: the same CV and ad with other answers, so that every figure on the result differs: R1 and R3 missing, and R3 only "nice to have".
export const otherReport = () =>
  liveReport({
    ad: { ...AD_READ, requirements: AD_READ.requirements.map((r) => (r.quote === "Experience leading a team of ten" ? { ...r, group: "nice" } : r)) },
    match: { results: MATCH_ANSWER.results.map((r) => (r.requirement === "R1" || r.requirement === "R3" ? { ...r, status: "missing", lines: [], quote: "" } : r)) },
  });

// CR-66: the same check with one more sentence in the ad, a condition that asks nothing of the person: met, partly and missing as before, and the condition listed apart, in no count.
export const conditionReport = () =>
  liveReport(
    {
      ad: {
        ...AD_READ,
        requirements: [
          ...AD_READ.requirements,
          { group: "must", type: "logistics", quote: "Remote, from anywhere", summary: "Remote", logistics: { kinds: ["place"], mode: "remote", places: [], hoursMin: null, hoursMax: null, durationWeeks: null, start: null, contract: null, permitCountry: null, otherKind: null } },
        ],
      },
    },
    `${AD_TEXT} Remote, from anywhere.`,
  );

// CR-68: an ad the reading found no requirement in
export const noMustReport = () => liveReport({ ad: { ...AD_READ, requirements: [] }, match: { results: [] } });

// CR-75: the same check with a misspelling in the CV line L3 ("Exel"): R1 stays met, matched to the CV's own words, and carries the typo
export const typoLines = CV_LINES.map((l, i) => (i === 2 ? "Built weekly sales reports in Exel and SQL" : l));
export async function typoReport() {
  const { generate } = standIn();
  return (await runLiveCheck({ lines: typoLines, adText: AD_TEXT }, { generate, modelId: "anthropic/claude-sonnet-5.5", now: new Date("2026-12-08T10:00:00Z") })).report;
}

// CR-140: the ad also asks for five years, and the CV writes one: code lowers the row to Missing and says both numbers
export async function yearsReport() {
  const { generate } = standIn({
    script: {
      ad: { ...AD_READ, requirements: [...AD_READ.requirements, { group: "must", type: "experience", quote: "5 years of experience as a data analyst", summary: "5 years as a data analyst", logistics: null }] },
      match: { results: [...MATCH_ANSWER.results, { requirement: "R7", status: "partly", lines: ["L2"], quote: "Data analyst", reason: "The same job, for a shorter time." }] },
    },
  });
  const lines = CV_LINES.map((l, i) => (i === 1 ? "1 year as a data analyst, Sample Foods GmbH" : l));
  return (await runLiveCheck({ lines, adText: `${AD_TEXT} 5 years of experience as a data analyst.` }, { generate, modelId: "anthropic/claude-sonnet-5.5", now: new Date("2026-12-08T10:00:00Z") })).report;
}

// CR-145: the same five years asked, and a CV that gives only dates: code counts 19 months and lowers the row to Missing
export async function datesReport() {
  const { generate } = standIn({
    script: {
      ad: { ...AD_READ, requirements: [{ group: "must", type: "experience", quote: "5 years of experience as a data analyst", summary: "5 years as a data analyst", logistics: null }] },
      match: { results: [{ requirement: "R1", status: "partly", lines: ["L3"], quote: "Data analyst", reason: "The same job, for a shorter time." }] },
    },
  });
  const lines = ["Jane Sample, Berlin", "Experience", "Data analyst, Sample Foods GmbH, Mar 2024 - Sep 2025", "Built weekly sales reports in Excel"];
  return (await runLiveCheck({ lines, adText: "Analyst wanted. 5 years of experience as a data analyst." }, { generate, modelId: "anthropic/claude-sonnet-5.5", now: new Date("2026-12-28T10:00:00Z") })).report;
}

// CR-141: a German CV and ad, invented, with stand-ins for the AI
export const GERMAN_LINES = [
  "Max Muster, Sachbearbeiter, Köln",
  "Berufserfahrung",
  "2019-2024 Sachbearbeiter, Muster GmbH",
  "Rechnungen geprüft und in SAP gebucht",
  "Telefonische Auskünfte an Kunden gegeben",
  "Die Weihnachtsfeier für das ganze Büro organisiert",
  "Ausbildung",
  "2016-2019 Kaufmann für Büromanagement",
  "Sprachen: Deutsch (Muttersprache), Englisch (B1)",
  "Excel-Listen für die Abteilungsleitung gepflegt",
];
export const GERMAN_CV = GERMAN_LINES.join("\n");
export const GERMAN_AD = "Sachbearbeiter Rechnungswesen bei Beispielwerke GmbH, Köln. Ihr Profil: Erfahrung mit SAP-Modulen. Sichere Excel-Kenntnisse. Erfahrung in der Lohnbuchhaltung.";
export async function germanReport() {
  const must = (type: "tool" | "experience", quote: string) => ({ group: "must" as const, type, quote, summary: quote, logistics: null });
  const { generate } = standIn({
    script: {
      ad: { title: "Sachbearbeiter Rechnungswesen", company: "Beispielwerke GmbH", requirements: [must("tool", "Erfahrung mit SAP-Modulen"), must("tool", "Sichere Excel-Kenntnisse"), must("experience", "Erfahrung in der Lohnbuchhaltung")] },
      match: {
        results: [
          { requirement: "R1", status: "partly", lines: ["L4"], quote: "in SAP gebucht", reason: "Die Zeile nennt SAP, kein Modul." },
          { requirement: "R2", status: "met", lines: ["L10"], quote: "Excel-Listen", reason: "Excel wird genannt." },
          { requirement: "R3", status: "missing", lines: [], quote: "", reason: "Keine Zeile nennt Lohnbuchhaltung." },
        ],
      },
    },
  });
  return (await runLiveCheck({ lines: GERMAN_LINES, adText: GERMAN_AD }, { generate, modelId: "anthropic/claude-sonnet-5.5", now: new Date("2026-12-08T10:00:00Z") })).report;
}
