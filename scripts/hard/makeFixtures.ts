// npm run hard:fixtures (CR-105): writes the invented two-column CV (H5) to fixtures/hard-cases/. No AI, no network. A test checks the committed file is exactly what this writes.
import { mkdirSync, writeFileSync } from "node:fs";
import { buildPdf } from "../ats/pdfWriter";
import { H5_PDF } from "./h5Pdf";

mkdirSync("fixtures/hard-cases", { recursive: true });
writeFileSync("fixtures/hard-cases/h5-two-column.pdf", buildPdf(H5_PDF));
console.log("1 invented CV written to fixtures/hard-cases/");
