import { FEEDBACK_HREF, LINK_FEEDBACK } from "@/lib/shell/feedback";

// CR-42: the one footer of every page, the demo included (app/layout.tsx). A server component: no script, no request. The link is a plain email link:
// it opens the person's own email app (lib/shell/feedback.ts); the privacy page says so (CLAIM_C22).
export default function SiteFooter() {
  return (
    <footer className="small muted border-t border-[var(--line-soft)]">
      <div className="shell px-4">
        <a href={FEEDBACK_HREF} className="link inline-block py-3">
          {LINK_FEEDBACK}
        </a>
      </div>
    </footer>
  );
}
