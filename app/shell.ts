// ST-8: two small decisions of the page shell. Display only: nothing here judges a CV or an ad. Pure (tests/shell.test.ts).

export type Step = "cv" | "profile" | "ad" | "report";

// Which of the four steps the person is on, from what is on the screen.
export function currentStep(page: { cvRead: boolean; usingSaved: boolean; adStarted: boolean; hasReport: boolean }): Step {
  if (page.hasReport) return "report";
  if (page.adStarted || page.usingSaved) return "ad";
  return page.cvRead ? "profile" : "cv";
}

// The top bar is not drawn on the demo: it has its own banner, and nothing a person does in the demo may be saved.
export function showsTopBar(pathname: string): boolean {
  return !/^\/demo(\/|$)/.test(pathname);
}
