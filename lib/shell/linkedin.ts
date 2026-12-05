// CR-36 D: the address of LinkedIn's people search for a company. It is only an address: nothing here asks anything, and no LinkedIn programming
// interface is used. The browser goes there only when the person clicks the link (app/LinkedIn.tsx). Pure.

const PEOPLE_SEARCH = "https://www.linkedin.com/search/results/people/?keywords=";

// Null when there is no company name to search for.
export function linkedInPeopleUrl(company: string | null): string | null {
  const name = (company ?? "").replace(/\p{Surrogate}/gu, "").trim(); // a broken half of a character would make the encoding throw
  return name === "" ? null : PEOPLE_SEARCH + encodeURIComponent(name);
}
