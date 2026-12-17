import { FEEDBACK_HREF, LINK_FEEDBACK } from "@/lib/shell/feedback";
import { FOOTER_ABOUT, FOOTER_ABOUT_HREF, FOOTER_BUILT_BY } from "@/lib/shell/footer";

// CR-42: the one footer of every page, the demo included (app/layout.tsx). A server component: no script, no request. The feedback link is a plain email link:
// it opens the person's own email app (lib/shell/feedback.ts); the privacy page says so (CLAIM_C22).
// CR-120: beside it, "Built by Chinmay Kashyap · About this project": a plain link to the project's page on the owner's site (lib/shell/footer.ts). Nothing is sent from here; the other site is only opened if the person follows it.
export default function SiteFooter() {
  return (
    <footer className="small muted border-t border-[var(--line-soft)]">
      <div className="shell flex flex-wrap items-center gap-x-6 px-4">
        <a href={FEEDBACK_HREF} className="link inline-block py-3">
          {LINK_FEEDBACK}
        </a>
        <p>
          {FOOTER_BUILT_BY} ·{" "}
          <a href={FOOTER_ABOUT_HREF} rel="noopener noreferrer" className="link inline-block py-3">
            {FOOTER_ABOUT}
          </a>
        </p>
      </div>
    </footer>
  );
}
