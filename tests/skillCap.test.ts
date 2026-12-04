import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ConfirmBox from "@/app/ConfirmBox";
import { skills } from "@/fixtures/skills";
import { buildCheckPlan } from "@/lib/cv/checkPlan";
import { buildProfile, initialConfirm } from "@/lib/cv/profile";
import { fromCv, MAX_SKILLS } from "@/lib/engine/fromCv";
import { loadProfile, saveProfile } from "@/lib/saved/saved";
import { MemoryStore } from "@/lib/saved/store";
import { job } from "./support/evidenceFixtures";

// EC-7c item 1 (AM33): nothing else breaks with 150 skills. HAND-WORKED: 3 invented lines of 50 names each give 150 skills.
//   The confirm box draws 150 tick boxes for skills (plus 3 for the work modes). The check sends CV lines, not skills: 3 entries. The saved
//   profile holds 150 kept skills, each with its line: about 150 x (350 characters of line + 85 of the rest), so between 60,000 and 80,000.

const letters = (i: number) => String.fromCharCode(97 + Math.floor(i / 26)) + String.fromCharCode(97 + (i % 26));
const NAMES = ["zxa", "zxb", "zxc"].map((tag) => Array.from({ length: 50 }, (_, i) => `${tag}${letters(i)}`));
const LINES = NAMES.map((n) => n.join(", "));
const reading = fromCv({ skills: NAMES.flatMap((n, k) => n.map((name) => ({ name, line: k + 1, quote: LINES[k] }))) }, LINES, skills);
const confirm = initialConfirm(reading.skills);
const built = buildProfile(LINES, reading.skills, confirm, skills);

describe("EC-7c 1: 150 skills", () => {
  it("SC1: all 150 are kept and ticked", () => {
    expect(MAX_SKILLS).toBe(150);
    expect(reading.skills).toHaveLength(150);
    expect(reading.removed).toEqual([]);
    expect(confirm.keptIds).toHaveLength(150);
  });

  it("SC2: the confirm box draws them all", () => {
    const html = renderToStaticMarkup(createElement(ConfirmBox, { proposals: reading.skills, confirm, onChange: () => {}, built }));
    expect(html.split('type="checkbox"').length - 1).toBe(150 + 3);
  });

  it("SC3: the check request is made of CV lines, not skills", () => {
    const plan = buildCheckPlan(job(), built, skills, reading.skills);
    expect(plan.entries).toHaveLength(3);
    expect(plan.entriesNotSent).toBe(0);
  });

  it("SC4: the saved profile is accepted by its schema, loads again and stays small", async () => {
    const store = new MemoryStore();
    const stamps = { vocabularyHash: "test-vocabulary", readingVersion: "test-reading", adRequestHash: "test-request" };
    expect(await saveProfile({ store, stamps }, built)).toEqual({ ok: true });
    const loaded = await loadProfile({ store, stamps });
    expect(loaded.ok && loaded.saved?.unlistedKept?.length).toBe(150);
    const size = JSON.stringify((await store.list("profile"))[0].value).length;
    expect(size).toBeGreaterThan(60_000);
    expect(size).toBeLessThan(80_000);
  });
});
