import { describe, expect, it } from "vitest";
import { newCvFixtures } from "@/fixtures/bullet-eval";
import { numberLines } from "@/lib/cv/numberLines";
import { removeContactDetails } from "@/lib/cv/redact";

// CR-24, tests first (CR-12 open product point 4): the four CVs that step 8.3 invented carry only the project's reserved fake contact details. The page removes
// them before it numbers the lines, so what the pairs and the AI see is as before. Invented text only.

const CONTACT_LINE = "jane.sample@example.com | +49 30 0000000";

describe("CR-24: the contact details of step 8.3's invented CVs are the reserved fakes", () => {
  it("FC1: they are the four CVs of the bullets eval", () => {
    expect(newCvFixtures.map((c) => c.id)).toEqual(["cv-6-product", "cv-7-quality", "cv-8-sales", "cv-9-hidden-duty"]);
  });

  it("FC2: line 2 of each is the reserved email and phone, and the text holds no other email address and no other phone number", () => {
    for (const c of newCvFixtures) {
      expect(c.text.split("\n")[1], c.id).toBe(CONTACT_LINE);
      expect(c.text.match(/[^\s|]+@[^\s|]+/g), c.id).toEqual(["jane.sample@example.com"]);
      // a run of 7 or more digits, spaces allowed, is a phone number; a range of years has a dash and does not count
      expect(c.text.match(/\+?\d(?: ?\d){6,}/g), c.id).toEqual(["+49 30 0000000"]);
    }
  });

  it("FC3: the page removes both, so line 2 reads as before", () => {
    for (const c of newCvFixtures) expect(numberLines(removeContactDetails(c.text))[1], c.id).toBe("[email removed] | [phone removed]");
  });
});
