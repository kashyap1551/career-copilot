import Link from "next/link";
import { LABEL_BACK_TO_APP } from "@/lib/privacy/messages";

// CR-123: the one way back to the front page, in the approved words of the privacy page ("Back to the app"), for the pages that had none: the 404 page, the interview prep demo, the Market demo and the Market page.
// A plain link (prefetch off, like every other link of the site); the hit area is 44 px tall.
export default function BackLink() {
  return (
    <Link href="/" prefetch={false} className="link inline-flex min-h-11 items-center self-start">
      {LABEL_BACK_TO_APP}
    </Link>
  );
}
