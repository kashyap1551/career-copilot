import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ACCESS_HEADER } from "@/lib/ai/accessMessages";
import { POST } from "@/app/api/link/route";

// CR-56 B6: the REAL route file with the REAL access check. Only links that are refused before any network (a refused site, a bad link) are used here, so nothing is requested. The code is a made-up one.
const CODE = "test-code-0123456789abcdef";
beforeEach(() => vi.stubEnv("V2_ENABLED", "true")); // CR-62b: the route is behind the switch (off: tests/v2live/switchOff.test.ts)
afterEach(() => vi.unstubAllEnvs());
const send = (body: unknown, code?: string) =>
  POST(new Request("http://localhost/api/link", { method: "POST", headers: { "content-type": "application/json", ...(code === undefined ? {} : { [ACCESS_HEADER]: code }) }, body: JSON.stringify(body) }));

describe("CR-56 B6: POST /api/link is behind the access code, as every live route", () => {
  it("RT1: with a code configured, no code and a wrong code are 401 before the body is read", async () => {
    vi.stubEnv("ACCESS_CODE", CODE);
    expect((await send({ url: "https://www.linkedin.com/jobs/view/1" })).status).toBe(401);
    expect((await send({ url: "https://www.linkedin.com/jobs/view/1" }, "wrong-code-0123456789abcdef")).status).toBe(401);
    expect((await send("not even an object")).status).toBe(401);
  });
  it("RT2: with the right code the read goes on: a refused site is 422 with its sentence, a bad body is 400", async () => {
    vi.stubEnv("ACCESS_CODE", CODE);
    const refused = await send({ url: "https://www.linkedin.com/jobs/view/1" }, CODE);
    expect(refused.status).toBe(422);
    expect(await refused.json()).toEqual({ error: "This site doesn't let us read its job pages. Copy the ad's text and paste it here instead.", code: "blocked-site" });
    expect((await send({ url: "nope" }, CODE)).status).toBe(400);
  });
  it("RT3: in production with no code configured the route fails closed, like the others", async () => {
    vi.stubEnv("ACCESS_CODE", "");
    vi.stubEnv("NODE_ENV", "production");
    expect((await send({ url: "https://www.linkedin.com/jobs/view/1" })).status).not.toBe(422);
    expect((await send({ url: "https://www.linkedin.com/jobs/view/1" })).status).toBeGreaterThanOrEqual(500);
  });
});
