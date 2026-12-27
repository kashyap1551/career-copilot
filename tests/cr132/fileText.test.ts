// CR-132, part 3 of the night (breaking it): a binary file renamed .txt was put into the box without a word (F55), and a PDF chosen without a connection was called damaged (F56).
import { afterEach, describe, expect, it, vi } from "vitest";
import { fileToText } from "@/lib/cv/fileToText";
import { CHECK_UNREACHABLE } from "@/lib/cv/checkWording";

const file = (name: string, content: string | Uint8Array) => new File([content as BlobPart], name);

afterEach(() => vi.unstubAllGlobals());

describe("CR-132: files", () => {
  it("FT1: a .txt that is really a binary file is refused as unreadable", async () => {
    const r = await fileToText(file("binary.txt", new Uint8Array(Array.from({ length: 512 }, (_, i) => i % 256))));
    expect(r.ok).toBe(false);
  });
  it("FT2: tabs, emoji, German letters and Arabic are ordinary text", async () => {
    const r = await fileToText(file("cv.txt", "Jane Sample\r\n\tBüro in Köln 🙂\nالعربية\fpage two"));
    expect(r.ok).toBe(true);
  });
  it("FT3: without a connection, a file whose reader cannot load is not called damaged", async () => {
    vi.stubGlobal("navigator", { onLine: false });
    const r = await fileToText(file("cv.pdf", "%PDF-1.4 cut off"));
    expect(r).toMatchObject({ ok: false, message: CHECK_UNREACHABLE });
  });
  it("FT4: with a connection, a damaged file is still called unreadable", async () => {
    vi.stubGlobal("navigator", { onLine: true });
    const r = await fileToText(file("cv.pdf", "%PDF-1.4 cut off"));
    expect(r).toMatchObject({ ok: false });
    expect((r as { message: string }).message).toContain("could not be read");
  });
});
