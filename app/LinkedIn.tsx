import { LINKEDIN_DEMO, LINKEDIN_SHORT, linkedInWords } from "@/lib/shell/boardWording";
import { linkedInPeopleUrl } from "@/lib/shell/linkedin";
import { LINKEDIN_DEMO_ON } from "@/lib/shell/switchedWording";
import { useSwitchedOn } from "./SwitchedOn";

// CR-36 D: "People at <company> on LinkedIn". A plain anchor: the browser asks LinkedIn nothing until the person clicks it, it opens a new tab, and that
// tab is told nothing about this page (noopener noreferrer). In the demo the same words stand on a button that is off, with a line that says why.
// Nothing is shown for an ad without a company name.

export function LinkedInPeople({ company }: { company: string | null }) {
  const address = linkedInPeopleUrl(company);
  if (address === null) return null;
  return (
    <div className="linkedin flex flex-col items-start gap-1">
      <a href={address} target="_blank" rel="noopener noreferrer" className="link inline-block py-2">
        {linkedInWords((company ?? "").trim())}
      </a>
      <p className="muted small">{LINKEDIN_SHORT}</p>
    </div>
  );
}

export function LinkedInOff({ company }: { company: string | null }) {
  const switchedOn = useSwitchedOn(); // CR-63
  if (linkedInPeopleUrl(company) === null) return null;
  return (
    <div className="linkedin flex flex-col items-start gap-1">
      <button type="button" className="btn btn-secondary" disabled>
        {linkedInWords((company ?? "").trim())}
      </button>
      <p className="muted small">{switchedOn ? LINKEDIN_DEMO_ON : LINKEDIN_DEMO}</p>
    </div>
  );
}
