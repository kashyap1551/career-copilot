// CR-87: the sheet on which the owner gives 50 requirements their skill names by hand, BEFORE any model has named them (bar B2). Pure; the entry is labelSheet.ts.

type ReadAd = { id: string; requirements: { group: string; type: string; quote: string; summary: string }[] };
export type LabelItem = { key: string; type: string; quote: string; summary: string };

const SKILL_TYPES = ["tool", "experience", "education", "language"];

// the requirements that would get a name, one from each ad in turn until there are `most`
export function pickRequirements(ads: ReadAd[], most: number): LabelItem[] {
  const queues = ads.map((ad) =>
    ad.requirements.flatMap((r, i) => ((r.group === "must" || r.group === "nice") && SKILL_TYPES.includes(r.type) ? [{ key: `${ad.id}:R${i + 1}`, type: r.type, quote: r.quote, summary: r.summary }] : [])),
  );
  const picked: LabelItem[] = [];
  for (let turn = 0; picked.length < most && queues.some((q) => turn < q.length); turn++) {
    for (const q of queues) if (turn < q.length && picked.length < most) picked.push(q[turn]);
  }
  return picked;
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function sheetHtml(items: LabelItem[], names: readonly string[]): string {
  const options = ['<option value="?">choose…</option>', '<option value="">No skill (not about one skill)</option>', ...names.map((n) => `<option value="${escape(n)}">${escape(n)}</option>`), '<option value="*">Another name (type it)</option>'].join("");
  const rows = items
    .map(
      (r, i) =>
        `<tr data-key="${escape(r.key)}"><td>${i + 1}</td><td><strong>${escape(r.summary)}</strong><br><span>${escape(r.quote)}</span></td><td><select>${options}</select><input placeholder="your name for it" hidden></td></tr>`,
    )
    .join("\n");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Skill labels</title>
<style>body{font:15px/1.4 system-ui;margin:24px;max-width:900px}table{border-collapse:collapse;width:100%}td{border-top:1px solid #ccc;padding:8px;vertical-align:top}span{color:#555}select,input{font:inherit;width:230px;display:block;margin-bottom:4px}button{font:inherit;padding:8px 16px}</style></head>
<body>
<h1>Which skill is each requirement about?</h1>
<p>Pick one name for each. Use the list when a name fits; otherwise choose "Another name" and type a short one. "5 years of SQL" is SQL. "Fluent German" is German. Do this before any AI has named them.</p>
<p><strong id="count"></strong> <button id="save">Download my labels</button> Then move the file into the project's <code>private</code> folder, keeping its name market-labels.json.</p>
<table>
${rows}
</table>
<script>
const KEY = "cr87-labels";
const rows = [...document.querySelectorAll("tr[data-key]")];
const kept = JSON.parse(localStorage.getItem(KEY) || "{}");
const valueOf = (row) => { const s = row.querySelector("select"), t = row.querySelector("input"); return s.value === "?" ? null : s.value === "*" ? (t.value.trim() || null) : s.value; };
function update() {
  const all = {};
  for (const row of rows) { const v = valueOf(row); if (v !== null) all[row.dataset.key] = v; row.querySelector("input").hidden = row.querySelector("select").value !== "*"; }
  localStorage.setItem(KEY, JSON.stringify(all));
  document.getElementById("count").textContent = Object.keys(all).length + " of " + rows.length + " labelled.";
  return all;
}
for (const row of rows) {
  const s = row.querySelector("select"), t = row.querySelector("input");
  const had = kept[row.dataset.key];
  if (had !== undefined) { if ([...s.options].some((o) => o.value === had)) s.value = had; else { s.value = "*"; t.value = had; } }
  s.addEventListener("change", update); t.addEventListener("input", update);
}
update();
document.getElementById("save").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(update(), null, 1)], { type: "application/json" }));
  a.download = "market-labels.json";
  a.click();
});
</script>
</body></html>
`;
}
