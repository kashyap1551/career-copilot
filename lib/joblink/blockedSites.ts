// CR-56 B3: the sites whose job pages we do not read (their terms forbid automated access; docs/DECISIONS.md, CR-56). The answer is given at once, without a request. The name is matched as the
// last labels of the host: "linkedin.com" blocks "de.linkedin.com" but not "notlinkedin.com". Plain code, no network.

const NAMES = ["linkedin", "indeed", "glassdoor", "stepstone", "monster"]; // under any country ending: .com, .de, .co.uk, .com.au ...
const EXACT = ["xing.com", "lnkd.in"]; // XING (also kept as an exact name) and LinkedIn's link shortener

const ENDING = "(?:[a-z]{2,3}|co\\.[a-z]{2}|com\\.[a-z]{2})";
const NAME_RE = new RegExp(`(?:^|\\.)(?:${NAMES.join("|")})\\.${ENDING}$`);

export function isBlockedSite(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");
  return NAME_RE.test(host) || EXACT.some((e) => host === e || host.endsWith(`.${e}`));
}
