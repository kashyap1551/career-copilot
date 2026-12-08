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
  // CR-62: the privacy page follows the same switch (tests/v2live/privacyPage.test.ts), so the proxy matches it and version 2's own address too
  it("SW3: the proxy matches the pages that follow the switch, and nothing else", () => {
    // CR-63: the four pages whose words follow the switch (tests/v2live/switchedPages.test.ts), and their version 2 addresses
    expect(config.matcher).toEqual(["/", "/privacy", "/privacy/v2", "/v2", "/applications", "/applications/v2", "/plans", "/plans/v2", "/demo", "/demo/v2", "/demo/applications", "/demo/applications/v2"]);
  });
  // CR-62b: app/api/link/route.ts reads the switch, because the link reader now belongs to version 2
  // CR-62: lib/privacy/facts.ts names version 2's code files as the sources of the privacy sentences (a record, never an import), so it is read for its imports only
  it("SW4: version 1 does not know the live code: no file of v1 imports lib/v2/live or the OpenRouter package, and the privacy facts import nothing", () => {
    const v1 = [...walk("app"), ...walk("lib")].filter(
      (f) => /\.(ts|tsx)$/.test(f) && !f.startsWith("app/v2/") && !f.startsWith("app/api/v2/") && !f.startsWith("lib/v2/") && f !== "proxy.ts" && f !== "lib/privacy/facts.ts" && f !== "app/api/link/route.ts",
    );
    expect(v1.length).toBeGreaterThan(100);
    const bad = v1.filter((f) => /v2\/live|@openrouter|V2_ENABLED|OPENROUTER/.test(readFileSync(join(root, f), "utf8")));
    expect(bad).toEqual([]);
    expect(readFileSync(join(root, "lib/privacy/facts.ts"), "utf8")).not.toMatch(/^\s*import\b|\brequire\(|\bimport\(/m);
  });
  it("SW5: the page switch reads the switch at request time and shows the old CV step when it is off", () => {
    const page = readFileSync(join(root, "app/v2/page.tsx"), "utf8");
    expect(page).toContain("await connection();");
    expect(page).toContain("liveEnabled() ? <V2Live /> : <V2Flow />");
  });
});
