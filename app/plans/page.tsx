import type { Metadata } from "next";
import Link from "next/link";
import { LABEL_BACK_TO_APP, LABEL_TO_DEMO } from "@/lib/privacy/messages";
import { PLAN_BUNDLE, PLAN_BUNDLE_ITEMS, PLAN_BUNDLE_PRICE, PLAN_FREE, PLAN_FREE_ITEMS, PLANS_DESCRIPTION, PLANS_TITLE, PLANS_TOP } from "@/lib/shell/launchWording";

// CR-31 D: the plans page. Nothing is for sale: it shows how the product could earn money. A static server component: no client code, no request, no
// field, nothing kept. Every word comes from lib/shell/launchWording.ts and, for the two links, from the privacy page's own labels.

export const metadata: Metadata = {
  title: PLANS_TITLE,
  description: PLANS_DESCRIPTION,
};

// The build fails if this page ever needs request-time rendering (as app/privacy/page.tsx).
export const ensureStatic = "navigation";

function Plan({ name, price, items }: { name: string; price?: string; items: string[] }) {
  return (
    <section className="card stack">
      <h2 className="section-title">{name}</h2>
      {price && <p className="font-semibold">{price}</p>}
      <ul className="flex list-disc flex-col gap-2 pl-5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export default function PlansPage() {
  return (
    <main className="page">
      <h1 className="title">{PLANS_TITLE}</h1>
      <p className="callout">{PLANS_TOP}</p>
      <div className="plans">
        <Plan name={PLAN_FREE} items={PLAN_FREE_ITEMS} />
        <Plan name={PLAN_BUNDLE} price={PLAN_BUNDLE_PRICE} items={PLAN_BUNDLE_ITEMS} />
      </div>
      <p className="flex flex-wrap gap-4">
        <Link href="/" prefetch={false} className="link inline-block py-2">
          {LABEL_BACK_TO_APP}
        </Link>
        <Link href="/demo" prefetch={false} className="link inline-block py-2">
          {LABEL_TO_DEMO}
        </Link>
      </p>
    </main>
  );
}
