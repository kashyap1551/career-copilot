import type { Metadata } from "next";
import Link from "next/link";
import { LABEL_BACK_TO_APP } from "@/lib/privacy/messages";
import { BOARD_DESCRIPTION, BOARD_INTRO, BOARD_TITLE } from "@/lib/shell/boardWording";
import LiveBoard from "./LiveBoard";

// CR-36 C: the applications board, /applications. The page itself is static; what it shows is read from this browser after it loads (LiveBoard).

export const metadata: Metadata = {
  title: BOARD_TITLE,
  description: BOARD_DESCRIPTION,
};

// The build fails if this page ever needs request-time rendering (as app/privacy/page.tsx).
export const ensureStatic = "navigation";

export default function ApplicationsPage() {
  return (
    <main className="page">
      <h1 className="title">{BOARD_TITLE}</h1>
      <p className="muted small">{BOARD_INTRO}</p>
      <LiveBoard />
      <p>
        <Link href="/" prefetch={false} className="link inline-block py-2">
          {LABEL_BACK_TO_APP}
        </Link>
      </p>
    </main>
  );
}
