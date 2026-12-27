import Link from "next/link";
import { DEMO_BANNER, DEMO_EXIT } from "@/lib/demo/messages";
import BrandMark from "../BrandMark";

// Step 9.1 (docs/PLAN-9.1.md section 2.5): the banner and the one way out, around every page under /demo, so no demo screen
// can be shown without them. They stay at the top while the page scrolls.

export default function DemoLayout({ children }: LayoutProps<"/demo">) {
  return (
    <>
      <div
        role="status"
        className="small sticky top-0 z-10 border-b border-[var(--warn-line)] bg-[var(--warn-bg)] px-4 py-3"
      >
        <div className="column flex flex-wrap items-center gap-3">
          {/* CR-132 (finding F50): the demo has no top bar: a picture of it still says what it is */}
          <p className="brand">
            <BrandMark size={20} />
            <span className="brand-name">Career Co-pilot</span>
          </p>
          <p className="min-w-0 flex-1 basis-60 font-medium">{DEMO_BANNER}</p>
          <Link href="/" prefetch={false} className="btn btn-secondary ml-auto">
            {DEMO_EXIT}
          </Link>
        </div>
      </div>
      {children}
    </>
  );
}
