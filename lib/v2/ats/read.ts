// CR-89: a PDF to what the CV file check needs: its text in the file's order with places, its pictures, its fonts and its links. In the browser, from memory: no request is made with the file,
// nothing is stored and nothing is logged. The same reader and the same options as the CV step (lib/cv/fileToText.ts), so the text shown is what the app's own check would read.

import { MAX_CV_PAGES } from "../../cv/limits";
import type { PdfDoc, PdfPage } from "./types";

const MOST_CHARS = 100_000; // far beyond any CV

export class AtsFileError extends Error {
  constructor(public problem: "unreadable" | "too-long") {
    super(problem);
  }
}

export async function readPdf(bytes: Uint8Array): Promise<PdfDoc> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  if (typeof window !== "undefined") {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  }
  const task = pdfjs.getDocument({
    data: bytes.slice(), // pdf.js takes the buffer it is given
    useWasm: false,
    useWorkerFetch: false,
    useSystemFonts: false,
    disableFontFace: true,
    enableXfa: false,
    fontExtraProperties: true, // the fonts' names
    verbosity: 0,
  });
  const paint = (names: string[]) => new Set<number>(names.map((n) => (pdfjs.OPS as Record<string, number>)[n]));
  const PICTURES = paint(Object.keys(pdfjs.OPS).filter((n) => /^paint(Inline)?(Image|Jpeg|SolidColorImage)/.test(n)));
  const DRAWINGS = paint(["constructPath", "shadingFill"]);
  try {
    const doc = await task.promise;
    if (doc.numPages > MAX_CV_PAGES) throw new AtsFileError("too-long");
    const pages: PdfPage[] = [];
    let chars = 0;
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      const items = content.items.flatMap((i) =>
        "str" in i ? [{ str: i.str, x: i.transform[4] as number, y: i.transform[5] as number, width: i.width, size: Math.hypot(i.transform[2], i.transform[3]) || i.height, eol: i.hasEOL }] : [],
      );
      chars += items.reduce((sum, i) => sum + i.str.length, 0);
      if (chars > MOST_CHARS) throw new AtsFileError("too-long");

      const ops = await page.getOperatorList();
      const fonts = new Map<string, { name: string; type3: boolean }>();
      ops.fnArray.forEach((fn, at) => {
        if (fn !== pdfjs.OPS.setFont) return;
        const id = (ops.argsArray[at] as [string])[0];
        if (fonts.has(id) || !page.commonObjs.has(id)) return;
        const font = page.commonObjs.get(id) as { name?: string; isType3Font?: boolean };
        fonts.set(id, { name: (font.name ?? "").replace(/^[A-Z]{6}\+/, ""), type3: font.isType3Font === true });
      });
      const annotations = (await page.getAnnotations()) as { subtype?: string; url?: string; unsafeUrl?: string }[];

      pages.push({
        width: page.view[2] - page.view[0],
        items,
        picture: ops.fnArray.some((fn) => PICTURES.has(fn)),
        drawing: ops.fnArray.some((fn) => DRAWINGS.has(fn)),
        fonts: [...fonts.values()],
        links: annotations.flatMap((a) => (a.subtype === "Link" && (a.url ?? a.unsafeUrl) ? [(a.url ?? a.unsafeUrl)!] : [])),
      });
    }
    return { pages };
  } catch (error) {
    // nothing from the file goes further than the two words
    throw error instanceof AtsFileError ? error : new AtsFileError("unreadable");
  } finally {
    await task.destroy();
  }
}
