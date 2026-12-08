import type { Metadata } from "next";
import Link from "next/link";
import { LABEL_BACK_TO_APP, LABEL_TO_DEMO } from "@/lib/privacy/messages";
import { PLAN_FREE_ITEMS_ON } from "@/lib/shell/switchedWording";
import PlanItems from "./PlanItems";
import { PLAN_BUNDLE, PLAN_BUNDLE_ITEMS, PLAN_BUNDLE_PRICE, PLAN_FREE, PLAN_FREE_ITEMS, PLANS_DESCRIPTION, PLANS_TITLE, PLANS_TOP } from "@/lib/shell/launchWording";

// CR-31 D: the plans page. Nothing is for sale: it shows how the product could earn money. A static server component: no request, no field, nothing kept.
// Every word comes from lib/shell/launchWording.ts and, for the two links, from the privacy page's own labels.
// CR-63 B: the one piece of client code is the list of a plan (PlanItems.tsx): with version 2 switched on, the free plan lists less (lib/shell/switchedWording.ts).

export const metadata: Metadata = {
  title: PLANS_TITLE,
  description: PLANS_DESCRIPTION,
};

// The build fails if this page ever needs request-time rendering (as app/privacy/page.tsx).
export const ensureStatic = "navigation";

function Plan({ name, price, items, whenOn }: { name: string; price?: string; items: string[]; whenOn?: string[] }) {
  return (
    <section className="card stack">
      <h2 className="section-title">{name}</h2>
      {price && <p className="font-semibold">{price}</p>}
      <PlanItems items={items} whenOn={whenOn} />
    </section>
  );
}

export default function PlansPage() {
  return (
    <main className="page">
      <h1 className="title">{PLANS_TITLE}</h1>
      <p className="callout">{PLANS_TOP}</p>
      <div className="plans">
        <Plan name={PLAN_FREE} items={PLAN_FREE_ITEMS} whenOn={PLAN_FREE_ITEMS_ON} />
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
