import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { publicEnv } from "@/lib/env";
import { whatsappLink } from "@/lib/whatsapp";
import { NewsletterForm } from "./newsletter-form";

/**
 * Newsletter section. The email form needs the database (Phase 3); before
 * that, the section offers WhatsApp updates instead of a form that can't save.
 */
export function Newsletter() {
  return (
    <section aria-labelledby="newsletter-heading" className="border-t border-sand bg-ivory">
      <div className="container-luxe grid gap-10 py-20 lg:grid-cols-2 lg:items-end lg:py-24">
        <div>
          <p className="eyebrow">The RESH letter</p>
          <h2 id="newsletter-heading" className="mt-4 text-4xl leading-[1.05] sm:text-5xl">
            New scents, first.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-taupe-deep">
            Be the first to hear about new arrivals, limited editions and private offers. No noise — just fragrance.
          </p>
        </div>
        {publicEnv.hasSupabase ? (
          <NewsletterForm />
        ) : (
          <div className="flex flex-col gap-3 lg:items-end">
            <Button asChild variant="luxe" size="xl">
              <a
                href={whatsappLink("Hello RESH, please add me to your updates for new arrivals and offers.")}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle className="size-4" strokeWidth={1.5} aria-hidden />
                Get updates on WhatsApp
              </a>
            </Button>
            <p className="text-xs text-taupe-deep">Email sign-up is coming soon.</p>
          </div>
        )}
      </div>
    </section>
  );
}
