import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// ST-6b: the app's own icon (a rounded teal square with a plain check mark), in place of the Next.js starter's. Written before the files.
// HAND-WORKED: a PNG starts with the bytes 89 50 4E 47 0D 0A 1A 0A and holds its width and height as 4-byte numbers at positions 16 and 20.
// An ICO starts 00 00 01 00, then the number of pictures; each entry is 16 bytes: width, height, ..., the size (position 14) and the place (18).

const PNG = "89504e470d0a1a0a";
const size = (png: Buffer) => [png.readUInt32BE(16), png.readUInt32BE(20)];

describe("ST-6b: the icons", () => {
  it("IC1: icon.svg: a rounded teal square and a check mark drawn as a line, no letters", () => {
    const svg = readFileSync("app/icon.svg", "utf8");
    expect(svg).toMatch(/<rect[^>]*rx="\d+"[^>]*fill="#0f766e"/);
    expect(svg).toMatch(/<path[^>]*stroke="#ffffff"/);
    expect(svg).not.toMatch(/<text|<image|href=/);
  });

  it("IC2: apple-icon.png is a 180 by 180 PNG", () => {
    const png = readFileSync("app/apple-icon.png");
    expect(png.subarray(0, 8).toString("hex")).toBe(PNG);
    expect(size(png)).toEqual([180, 180]);
  });

  it("IC3: favicon.ico holds one PNG of 48 by 48", () => {
    const ico = readFileSync("app/favicon.ico");
    expect(ico.subarray(0, 6).toString("hex")).toBe("000001000100");
    expect([ico[6], ico[7]]).toEqual([48, 48]);
    const [length, offset] = [ico.readUInt32LE(14), ico.readUInt32LE(18)];
    expect([offset, length]).toEqual([22, ico.length - 22]);
    const png = ico.subarray(offset);
    expect(png.subarray(0, 8).toString("hex")).toBe(PNG);
    expect(size(png)).toEqual([48, 48]);
  });
});
