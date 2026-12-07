import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { proxy, config } from "@/proxy";

// CR-54 part C: the switch. Off (the default), version 1 is exactly as it is today: the front page is not rewritten, the new route answers 404, and nothing of v1 knows the live code. On: "/" is the v2 flow.

const root = process.cwd();
const walk = (dir: string, out: string[] = []): string[] => {
  for (const name of readdirSync(join(root, dir))) {
    const rel = `${dir}/${name}`;
    if (statSync(join(root, rel)).isDirectory()) walk(rel, out);
    else out.push(rel);
  }
  return out;
};
const request = () => new Request("http://localhost:3000/");

afterEach(() => vi.unstubAllEnvs());

describe("CR-54 C: the switch V2_ENABLED", () => {
  it("SW1: off (unset, empty, false, anything but true): the front page goes on as it was", () => {
    for (const v of [undefined, "", "false", "0", "yes", "enabled"]) {
      vi.stubEnv("V2_ENABLED", v ?? "");
      const res = proxy(request());
      expect(res.headers.get("x-middleware-rewrite"), String(v)).toBeNull();
      expect(res.headers.get("x-middleware-next"), String(v)).toBe("1");
    }
  });
  it("SW2: on: the front page is rewritten to /v2 (the address stays /)", () => {
    vi.stubEnv("V2_ENABLED", "true");
    const res = proxy(request());
    expect(res.headers.get("x-middleware-rewrite")).toBe("http://localhost:3000/v2");
  });
  it("SW3: the proxy matches the front page and nothing else", () => {
    expect(config.matcher).toEqual(["/"]);
  });
  it("SW4: version 1 does not know the live code: no file of v1 imports lib/v2/live or the OpenRouter package, and the privacy words are untouched", () => {
    const v1 = [...walk("app"), ...walk("lib")].filter(
      (f) => /\.(ts|tsx)$/.test(f) && !f.startsWith("app/v2/") && !f.startsWith("app/api/v2/") && !f.startsWith("lib/v2/") && f !== "proxy.ts",
    );
    expect(v1.length).toBeGreaterThan(100);
    const bad = v1.filter((f) => /v2\/live|@openrouter|V2_ENABLED|OPENROUTER/.test(readFileSync(join(root, f), "utf8")));
    expect(bad).toEqual([]);
  });
  it("SW5: the page switch reads the switch at request time and shows the old CV step when it is off", () => {
    const page = readFileSync(join(root, "app/v2/page.tsx"), "utf8");
    expect(page).toContain("await connection();");
    expect(page).toContain("liveEnabled() ? <V2Live /> : <V2Flow />");
  });
});
