import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPolicy, policies } from "@/content/policies";
import { whatsappLink } from "@/lib/whatsapp";

export const dynamicParams = false;

export function generateStaticParams() {
  return policies.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/policies/[slug]">): Promise<Metadata> {
  const policy = getPolicy((await params).slug);
  return policy ? { title: policy.title, description: policy.summary, alternates: { canonical: `/policies/${policy.slug}` } } : {};
}

export default async function PolicyPage({ params }: PageProps<"/policies/[slug]">) {
  const policy = getPolicy((await params).slug);
  if (!policy) notFound();

  return (
    <div className="container-luxe grid gap-12 pt-12 pb-24 lg:grid-cols-[14rem_1fr] lg:gap-20 lg:pt-16">
      <nav aria-label="Customer care" className="order-2 lg:order-1">
        <p className="eyebrow">Customer care</p>
        <ul className="mt-5 flex flex-col gap-3 text-sm">
          {policies.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/policies/${p.slug}`}
                aria-current={p.slug === policy.slug ? "page" : undefined}
                className="text-taupe-deep transition-colors hover:text-charcoal aria-[current=page]:text-charcoal aria-[current=page]:underline aria-[current=page]:underline-offset-4"
              >
                {p.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <article className="order-1 max-w-2xl lg:order-2">
        <h1 className="text-5xl leading-none sm:text-6xl">{policy.title}</h1>
        <p className="mt-5 text-base text-taupe-deep">{policy.summary}</p>
        {policy.sections.map((s) => (
          <section key={s.heading} className="mt-12">
            <h2 className="text-3xl">{s.heading}</h2>
            {s.body.map((para) => (
              <p key={para.slice(0, 40)} className="mt-4 text-sm leading-relaxed text-charcoal/85 sm:text-base">
                {para}
              </p>
            ))}
          </section>
        ))}
        <p className="mt-14 border-t border-sand pt-8 text-sm text-taupe-deep">
          Need help?{" "}
          <a href={whatsappLink(`Hello RESH, I have a question about your ${policy.title.toLowerCase()}.`)} target="_blank" rel="noopener noreferrer" className="text-charcoal underline underline-offset-4">
            Message us on WhatsApp
          </a>
          .
        </p>
      </article>
    </div>
  );
}
