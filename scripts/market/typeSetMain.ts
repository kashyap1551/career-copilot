import type { GroupAd } from "../../lib/v2/market/group";
import { LINE_KINDS } from "../../lib/v2/market/lineTypes";

// CR-102: the new test set for the grouping pass (docs/rounds/CR-102.md): about 40 requirement lines from ads that are NOT in Set 2, for the owner to label by hand BEFORE any model has seen them. Pure; the
// entries are typeSet.ts (the sheet) and typeRunMain.ts (the paid run, which the owner types). The ads' words are real, so everything made from them goes under private/ (git ignores it).

export type ReadAd = { id: string; requirements: { group: string; type: string; quote: string; summary: string }[] };
export type SetItem = { key: string; ad: string; type: string; quote: string; summary: string }; // `type` is the check's own type of the line, kept only to pick a spread
export type Label = { type: (typeof LINE_KINDS)[number]; skill: string | null }; // the owner's: a skill name only for the type "skill"

export const SET_SIZE = 40;
// how many lines of each of the check's own types the sheet holds, so that every kind of line is on it (the check's type is a rough guide: the owner's labels are the truth)
export const QUOTAS: Record<string, number> = { tool: 7, experience: 6, education: 5, language: 5, quality: 10, logistics: 7 };

const askable = (r: { group: string }) => r.group === "must" || r.group === "nice";
const keyOf = (ad: string, i: number) => `${ad}:R${i + 1}`;

// the lines of one ad that the Market view asks about, numbered as the app numbers them: R1, R2, ... counting every requirement of the ad
export function askableAds(ads: ReadAd[]): GroupAd[] {
  return ads
    .map((ad) => ({ id: ad.id, requirements: ad.requirements.flatMap((r, i) => (askable(r) ? [{ id: `R${i + 1}`, type: r.type as never, quote: r.quote.slice(0, 1000), summary: r.summary.slice(0, 1000) }] : [])) }))
    .filter((ad) => ad.requirements.length > 0);
}

// the sheet's lines: for each of the check's types in turn, one line from each ad in turn until its quota is met; what is still short is filled from the lines left, ad by ad. Shown in the order of the ads.
export function pickSet(ads: ReadAd[], size = SET_SIZE): SetItem[] {
  const lines = ads.map((ad) => ad.requirements.flatMap((r, i) => (askable(r) ? [{ key: keyOf(ad.id, i), ad: ad.id, type: r.type, quote: r.quote, summary: r.summary }] : [])));
  const taken = new Set<string>();
  const picked: SetItem[] = [];
  const take = (line: SetItem) => {
    taken.add(line.key);
    picked.push(line);
  };
  for (const [type, quota] of Object.entries(QUOTAS)) {
    let got = 0;
    for (let turn = 0; got < quota && picked.length < size; turn++) {
      let any = false;
      for (const own of lines) {
        const left = own.filter((l) => l.type === type && !taken.has(l.key));
        if (left.length > 0 && got < quota && picked.length < size) {
          take(left[0]);
          got += 1;
          any = true;
        }
      }
      if (!any) break;
    }
  }
  for (let turn = 0; picked.length < size && lines.some((l) => l.some((x) => !taken.has(x.key))); turn++) {
    for (const own of lines) {
      const left = own.find((l) => !taken.has(l.key));
      if (left && picked.length < size) take(left);
    }
  }
  const order = new Map(lines.flatMap((own, a) => own.map((l, i) => [l.key, a * 1000 + i] as const)));
  return picked.sort((a, b) => order.get(a.key)! - order.get(b.key)!);
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const TYPE_CHOICES: { value: Label["type"]; text: string }[] = [
  { value: "skill", text: "A skill (a tool, a method, a field of work or knowledge)" },
  { value: "years", text: "Years of experience, or a level (no skill named)" },
  { value: "degree", text: "A degree or certificate (no skill named)" },
  { value: "language", text: "A spoken or written language" },
  { value: "trait", text: "A personal trait or way of working" },
  { value: "other", text: "Something else (places, hours, permits, tasks…)" },
];

// the page the owner labels on. No request goes out (nothing is loaded from outside, nothing is sent); the labels are kept in this browser's page storage while he works and are saved as a file he hands back.
export function sheetHtml(items: SetItem[]): string {
  const options = ['<option value="?">choose…</option>', ...TYPE_CHOICES.map((c) => `<option value="${c.value}">${escape(c.text)}</option>`)].join("");
  const rows = items
    .map(
      (r, i) =>
        `<tr data-key="${escape(r.key)}"><td>${i + 1}</td><td><strong>${escape(r.summary)}</strong><br><span>${escape(r.quote)}</span></td><td><select aria-label="Type of line ${i + 1}">${options}</select><input list="names" placeholder="skill name, 1 to 4 words" aria-label="Skill name of line ${i + 1}" hidden></td></tr>`,
    )
    .join("\n");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Label sheet</title>
<style>body{font:15px/1.4 system-ui;margin:24px;max-width:960px}table{border-collapse:collapse;width:100%}td{border-top:1px solid #ccc;padding:8px;vertical-align:top}span{color:#555}select,input{font:inherit;width:300px;display:block;margin-bottom:4px}button{font:inherit;padding:8px 16px}.ok{color:#0a6b2d}</style></head>
<body>
<h1>What is each requirement line?</h1>
<p>For each line, pick what kind of line it is. If it is a skill, type a short name for the skill, the way you would write it on a CV ("SQL", "Project management"). Use exactly the same name every time two lines ask for the same skill. If two lines ask for different skills, give them different names. A line that names a skill and also years ("5 years of SQL") is a skill: SQL.</p>
<p>Do this before any AI has seen these lines. There is nothing on this page from an AI.</p>
<p><strong id="count"></strong> <button id="save">Download my labels</button></p>
<p id="saved" class="ok"></p>
<p>Then move the downloaded file into the project's <code>private</code> folder and name it <code>cr102-labels.json</code>.</p>
<datalist id="names"></datalist>
<table>
${rows}
</table>
<script>
const KEY = "cr102-labels";
const rows = [...document.querySelectorAll("tr[data-key]")];
let kept = {};
try { kept = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { kept = {}; }
const labelOf = (row) => {
  const s = row.querySelector("select"), t = row.querySelector("input");
  if (s.value === "?") return null;
  if (s.value !== "skill") return { type: s.value, skill: null };
  const name = t.value.trim().replace(/\\s+/g, " ");
  return name ? { type: "skill", skill: name } : null;
};
function update() {
  const all = {};
  const names = new Set();
  for (const row of rows) {
    const s = row.querySelector("select"), t = row.querySelector("input");
    t.hidden = s.value !== "skill";
    const v = labelOf(row);
    if (v) { all[row.dataset.key] = v; if (v.skill) names.add(v.skill); }
  }
  document.getElementById("names").innerHTML = [...names].sort().map((n) => '<option value="' + n.replace(/"/g, "&quot;") + '">').join("");
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {}
  document.getElementById("count").textContent = Object.keys(all).length + " of " + rows.length + " labelled.";
  return all;
}
for (const row of rows) {
  const s = row.querySelector("select"), t = row.querySelector("input");
  const had = kept[row.dataset.key];
  if (had) { s.value = had.type; t.value = had.skill || ""; }
  s.addEventListener("change", update); t.addEventListener("input", update);
}
update();
document.getElementById("save").addEventListener("click", () => {
  const all = update();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(all, null, 1)], { type: "application/json" }));
  a.download = "cr102-labels.json";
  a.click();
  document.getElementById("saved").textContent = "Saved " + Object.keys(all).length + " labels as cr102-labels.json (look in your Downloads folder).";
});
</script>
</body></html>
`;
}
