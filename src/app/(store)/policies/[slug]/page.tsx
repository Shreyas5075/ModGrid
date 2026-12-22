import { notFound } from "next/navigation";
import Link from "next/link";

const POLICIES: Readonly<Record<string, { title: string; updated: string; sections: Array<{ heading: string; body: string }> }>> = {
  shipping: {
    title: "Shipping Policy",
    updated: "December 2026 (Draft)",
    sections: [
      {
        heading: "Launch Corridor & Pan-India Dispatch",
        body: "Orders inside the Udupi–Manipal (576101–576105) and Mangalore–Surathkal–Mulki (575001–575014, 574154) corridor target 1–2 business day delivery. Other Indian metros ship in 2–6 business days via courier partners (currently stubbed in Phase 1 test mode).",
      },
      {
        heading: "Shipping Charges",
        body: "Free shipping applies automatically on orders of ₹1,999 or above (GST-inclusive). Orders below ₹1,999 carry a flat ₹149 shipping fee.",
      },
      {
        heading: "COD Risk Controls",
        body: "Cash on Delivery is available only on serviceable COD pincodes for orders up to ₹4,999 and requires OTP confirmation before dispatch.",
      },
    ],
  },
  returns: {
    title: "Returns & Refunds",
    updated: "December 2026 (Draft)",
    sections: [
      {
        heading: "7-Day Unused Return Window",
        body: "Unused products in original packaging with intact 3M backing tapes and accessories may be requested for return within 7 days of delivery.",
      },
      {
        heading: "Refund Method",
        body: "Approved prepaid refunds go back to the original Razorpay payment source within 5–7 business days. COD refunds are processed via UPI/bank transfer after verification.",
      },
    ],
  },
  "fitment-guarantee": {
    title: "Fitment Guarantee (“Fits or Free Return”)",
    updated: "December 2026 (Draft)",
    sections: [
      {
        heading: "When the guarantee applies",
        body: "Starting in Phase 2, products marked “Verified fit for your car” in our My Garage engine qualify for a free return/replacement if the part fails to fit your exact selected make, model, generation, year, and variant.",
      },
      {
        heading: "Exclusions",
        body: "Products marked “Fitment not verified” or universal accessories are excluded from the free-return guarantee. Never force-fit or drill into a part without confirming compatibility first.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    updated: "December 2026 (Draft)",
    sections: [
      {
        heading: "Data Minimization",
        body: "We collect only contact, delivery, and order records required to fulfill orders and generate GST invoices. Uploaded customer photos (Phases 5–6) require explicit consent, strip EXIF GPS metadata, and provide a deletion option.",
      },
      {
        heading: "AI Preview Retention",
        body: "When Phase 6 AI Preview launches, customer car photos are private, watermarked as indicative only, deleted immediately on request, and auto-purged after 30 days.",
      },
    ],
  },
  terms: {
    title: "Terms of Service",
    updated: "December 2026 (Draft)",
    sections: [
      {
        heading: "Demo Storefront Notice",
        body: "This Phase 1 build is a test-mode MVP. Prices, demo workshop names, and GST invoice placeholders must be reviewed by a Chartered Accountant and legal counsel before live commercial launch.",
      },
      {
        heading: "Regulatory Responsibility",
        body: "Road-legal labels are informational only. Vehicle owners remain responsible for confirming local RTO and motor insurance rules before installing any modification.",
      },
    ],
  },
};

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const policy = POLICIES[slug];
  if (!policy) notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-8">
      <div className="space-y-2 border-b border-[var(--color-border-subtle)] pb-6">
        <p className="font-mono text-xs text-[var(--color-accent)]">Last updated: {policy.updated}</p>
        <h1 className="font-display text-3xl font-bold text-[var(--color-text-primary)]">
          {policy.title}
        </h1>
      </div>

      <div className="space-y-6">
        {policy.sections.map((s) => (
          <section key={s.heading} className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-[var(--color-text-primary)]">
              {s.heading}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">{s.body}</p>
          </section>
        ))}
      </div>

      <div className="border-t border-[var(--color-border-subtle)] pt-6 text-xs text-[var(--color-text-muted)]">
        Draft policy text — have a qualified Indian lawyer &amp; CA review prior to public launch.{" "}
        <Link href="/legal-guide" className="text-[var(--color-accent)] hover:underline">
          View Road-Legal Guide →
        </Link>
      </div>
    </article>
  );
}
