// CR-89: a very small PDF writer for the INVENTED test CVs of the CV file check (fixtures/ats/). No library. It writes only what those files need: A4 pages, ASCII text, one picture, link boxes,
// a Type 3 font, and a font whose letters come out as private-use signs. Pure: the same input gives the same bytes.

export type FontKey = "regular" | "bold" | "type3" | "unreadable";
export type Run = { text: string; x: number; y: number; size?: number; font?: FontKey; spacing?: number };
export type LinkBox = { url: string; x: number; y: number; width: number; height?: number };
export type PageSpec = { runs?: Run[]; picture?: boolean; drawing?: boolean; links?: LinkBox[] };

const FONT_ID: Record<FontKey, string> = { regular: "F1", bold: "F2", type3: "F3", unreadable: "F4" };

const escape = (s: string) => s.replace(/[\\()]/g, (c) => `\\${c}`);
const hex = (n: number, digits: number) => n.toString(16).toUpperCase().padStart(digits, "0");
const FIRST = 32;
const LAST = 126;
const CODES = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);

const stream = (body: string, dict = "") => `<< ${dict}/Length ${body.length} >>\nstream\n${body}\nendstream`;

// which character each code stands for: itself (the Type 3 font), or a private-use sign (the unreadable font)
const toUnicode = (offset: number) =>
  stream(
    [
      "/CIDInit /ProcSet findresource begin 12 dict begin begincmap",
      "/CMapName /Fixture def /CMapType 2 def",
      "1 begincodespacerange <00> <FF> endcodespacerange",
      `1 beginbfrange <${hex(FIRST, 2)}> <${hex(LAST, 2)}> <${hex(FIRST + offset, 4)}> endbfrange`,
      "endcmap CMapName currentdict /CMap defineresource pop end end",
    ].join("\n"),
  );

function content(page: PageSpec): string {
  const out: string[] = [];
  if (page.picture) out.push("q 495 0 0 742 50 50 cm /Im1 Do Q");
  if (page.drawing) out.push("50 50 200 200 re f");
  for (const r of page.runs ?? []) {
    out.push(`BT /${FONT_ID[r.font ?? "regular"]} ${r.size ?? 10} Tf ${r.spacing ?? 0} Tc 1 0 0 1 ${r.x} ${r.y} Tm (${escape(r.text)}) Tj ET`);
  }
  return out.join("\n");
}

export function buildPdf(pages: PageSpec[]): Uint8Array {
  const objects: string[] = [];
  const add = (body: string) => objects.push(body); // returns the object's number
  const reserve = () => add("");

  const catalog = reserve();
  const tree = reserve();
  const regular = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const bold = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");

  const glyph = add(stream("600 0 d0 50 0 500 650 re f"));
  const sameLetters = add(toUnicode(0));
  const names = CODES.map((c) => `/g${c}`);
  const type3 = add(
    `<< /Type /Font /Subtype /Type3 /Name /InventedType3 /FontBBox [0 0 600 700] /FontMatrix [0.001 0 0 0.001 0 0] /CharProcs << ${names.map((n) => `${n} ${glyph} 0 R`).join(" ")} >> ` +
      `/Encoding << /Type /Encoding /Differences [${FIRST} ${names.join(" ")}] >> /FirstChar ${FIRST} /LastChar ${LAST} /Widths [${CODES.map(() => 600).join(" ")}] /Resources << >> /ToUnicode ${sameLetters} 0 R >>`,
  );
  const privateLetters = add(toUnicode(0xe000));
  const unreadable = add(`<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding /ToUnicode ${privateLetters} 0 R >>`);

  // a grey 2 x 2 picture, written as hex so the file stays plain text
  const picture = add(stream("80C0C080>", "/Type /XObject /Subtype /Image /Width 2 /Height 2 /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /ASCIIHexDecode "));

  const fonts = `/Font << /F1 ${regular} 0 R /F2 ${bold} 0 R /F3 ${type3} 0 R /F4 ${unreadable} 0 R >>`;
  const kids = pages.map((page) => {
    const body = add(stream(content(page)));
    const annots = (page.links ?? []).map((l) =>
      add(`<< /Type /Annot /Subtype /Link /Rect [${l.x} ${l.y} ${l.x + l.width} ${l.y + (l.height ?? 12)}] /Border [0 0 0] /A << /S /URI /URI (${escape(l.url)}) >> >>`),
    );
    return add(
      `<< /Type /Page /Parent ${tree} 0 R /MediaBox [0 0 595 842] /Resources << ${fonts} /XObject << /Im1 ${picture} 0 R >> >> /Contents ${body} 0 R` +
        (annots.length ? ` /Annots [${annots.map((a) => `${a} 0 R`).join(" ")}]` : "") +
        " >>",
    );
  });

  objects[catalog - 1] = `<< /Type /Catalog /Pages ${tree} 0 R >>`;
  objects[tree - 1] = `<< /Type /Pages /Count ${kids.length} /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] >>`;

  let out = "%PDF-1.7\n";
  const offsets = objects.map((body, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(out); // every byte is ASCII, so the offsets above are byte offsets
}
