import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// CR-62b B: with the switch V2_ENABLED off, the site is what main serves: version 1's pages word for word, and nothing the branch added answers. Written before the change.
// HAND-WORKED from the round file: the job link reader (page and route), the CV step /v2 and its route /api/v2/cv are not there. No AI and no network: the reader of the CV is a fake, and the only link
// used is one of a refused site, which is turned away before anything is requested.

const readCvV2 = vi.fn();
vi.mock("@/lib/v2/readCvV2", () => ({ readCvV2: (...a: unknown[]) => readCvV2(...a) }));

import { POST as linkPost } from "@/app/api/link/route";
import { POST as cvPost } from "@/app/api/v2/cv/route";
import { ACCESS_HEADER } from "@/lib/ai/accessMessages";
import { NOT_AVAILABLE } from "@/lib/v2/live/wording";
import { config, proxy } from "@/proxy";
import { checkText, homeText } from "./pageText";

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), "utf8");
const CODE = "test-code-0123456789abcdef";
const OFF = ["", "false", "0", "yes", "enabled"];
const send = (route: (r: Request) => Promise<Response>, body: unknown) =>
  route(new Request("http://localhost/api", { method: "POST", headers: { "content-type": "application/json", [ACCESS_HEADER]: CODE }, body: JSON.stringify(body) }));

beforeEach(() => {
  readCvV2.mockReset();
  vi.stubEnv("ACCESS_CODE", CODE);
});
afterEach(() => vi.unstubAllEnvs());

describe("CR-62b B.3: the pages, word for word what main serves", () => {
  it("OFF1: the home page", () => {
    expect(homeText()).toBe(read("tests/v2live/home-off.txt"));
  });
  it("OFF2: version 1's check box", () => {
    expect(checkText()).toBe(read("tests/v2live/check-off.txt"));
  });
});

describe("CR-62b B.1: no link reader on version 1's page", () => {
  // The button shows only once a link is in the box, which a first drawing cannot show, so the files are read too.
  it("OFF3: no file of app/ outside version 2 knows the link reader", () => {
    const walk = (dir: string): string[] =>
      readdirSync(join(root, dir)).flatMap((name) => (statSync(join(root, dir, name)).isDirectory() ? walk(`${dir}/${name}`) : [`${dir}/${name}`]));
    const v1 = walk("app").filter((f) => /\.tsx?$/.test(f) && !f.startsWith("app/v2/") && !f.startsWith("app/api/") && !f.startsWith("app/privacy/v2/") && f !== "app/linkRead.ts");
    expect(v1).toContain("app/page.tsx");
    expect(v1.filter((f) => /linkRead|joblink|api\/link/.test(read(f)))).toEqual([]);
  });
});

describe("CR-62b B.1 and B.4: the routes and the page the branch added", () => {
  it("OFF4: /api/link answers 404, as the v2 check does, even with the right access code", async () => {
    for (const value of OFF) {
      vi.stubEnv("V2_ENABLED", value);
      const res = await send(linkPost, { url: "https://www.linkedin.com/jobs/view/1" });
      expect(res.status, value).toBe(404);
      expect(await res.json(), value).toEqual({ error: NOT_AVAILABLE });
    }
  });
  it("OFF5: /api/v2/cv answers 404 and no CV is read", async () => {
    for (const value of OFF) {
      vi.stubEnv("V2_ENABLED", value);
      const res = await send(cvPost, { lines: ["a made-up line"] });
      expect(res.status, value).toBe(404);
      expect(await res.json(), value).toEqual({ error: NOT_AVAILABLE });
    }
    expect(readCvV2).not.toHaveBeenCalled();
  });
  it("OFF6: the /v2 page is not there: the request goes to an address no page has", () => {
    expect(config.matcher).toContain("/v2");
    for (const value of OFF) {
      vi.stubEnv("V2_ENABLED", value);
      const res = proxy(new Request("http://localhost:3000/v2"));
      expect(res.headers.get("x-middleware-rewrite"), value).toBe("http://localhost:3000/no-such-page");
    }
    expect(existsSync(join(root, "app/no-such-page"))).toBe(false);
  });
  it("OFF7: with the switch on, /v2 is served as before", () => {
    vi.stubEnv("V2_ENABLED", "true");
    const res = proxy(new Request("http://localhost:3000/v2"));
    expect(res.headers.get("x-middleware-next")).toBe("1");
    expect(res.headers.get("x-middleware-rewrite")).toBeNull();
  });
});
