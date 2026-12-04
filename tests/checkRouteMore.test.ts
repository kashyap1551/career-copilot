import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST as POST_CHECK } from "@/app/api/check/route";
import { EXAMPLE_ANSWERS, goodBody, post, setUp, stubFetch, tearDown } from "./checkRouteKit";

// EC-10a, the route with answers that rest on more than one line. Fake fetch only (the kit), invented data, hand-worked. The four example entries are
// E1 "Stitched torn sails ...", E2 "Drew up the fortnightly crossing plan ...", E3 "Polished the brass lantern ...", E4 "Chatted in Basque ...".
beforeEach(() => {
  setUp();
});
afterEach(tearDown);

const withFirst = (first: Record<string, unknown>) => ({ answers: [first, ...EXAMPLE_ANSWERS.slice(1)] });
const reply = async () => (await POST_CHECK(post(goodBody()))).json();

describe("EC-10a /api/check: answers that cite more than one line (CRM)", () => {
  it("CRM1: a met answer with one proven extra: the route answers met with the main line AND the extra (entry number as sent, its quote); the other answers are as before, without a 'more'", async () => {
    stubFetch(withFirst({ requirement: 1, verdict: "met", entry: 1, quote: "Stitched torn sails", more: [{ entry: 2, quote: "Drew up the fortnightly crossing plan" }] }));
    const body = await reply();
    expect(body.answers[0]).toEqual({ requirement: 1, verdict: "met", entry: 1, quote: "Stitched torn sails", more: [{ entry: 2, quote: "Drew up the fortnightly crossing plan" }] });
    expect(Object.keys(body.answers[1]).sort()).toEqual(["entry", "quote", "requirement", "verdict"]);
    expect(body.thrownAway).toBe(0);
  });

  it("CRM2: an extra whose quote is not on its entry's line: the answer is partly, the main line is kept, and the failed extra is NOT in the answer", async () => {
    stubFetch(withFirst({ requirement: 1, verdict: "met", entry: 1, quote: "Stitched torn sails", more: [{ entry: 2, quote: "Polished the brass lantern" }] }));
    const body = await reply();
    expect(body.answers[0]).toEqual({ requirement: 1, verdict: "partly", entry: 1, quote: "Stitched torn sails" });
    expect(body.thrownAway).toBe(0);
  });

  it("CRM3: a none answer with extras is none, the extras are not echoed", async () => {
    stubFetch(withFirst({ requirement: 1, verdict: "none", entry: null, quote: null, more: [{ entry: 2, quote: "Drew up the fortnightly crossing plan" }] }));
    const body = await reply();
    expect(body.answers[0]).toEqual({ requirement: 1, verdict: "none", entry: null, quote: null });
  });

  it("CRM4: the answer of the route never holds a CV line or an entry name, with extras either", async () => {
    stubFetch(withFirst({ requirement: 1, verdict: "met", entry: 1, quote: "Stitched torn sails", more: [{ entry: 2, quote: "Drew up the fortnightly crossing plan" }] }));
    const text = JSON.stringify(await reply());
    expect(text).not.toContain("Sail repair");
    expect(text).not.toContain("and spliced new rope");
  });
});
