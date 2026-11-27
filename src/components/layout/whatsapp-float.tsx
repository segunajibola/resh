import { MessageCircle } from "lucide-react";
import { whatsappLink } from "@/lib/whatsapp";

/** Floating WhatsApp support button, bottom-right on every storefront page. */
export function WhatsAppFloat({ number }: { number: string }) {
  return (
    <a
      href={whatsappLink("Hello RESH, I'd like some help choosing a fragrance.", number)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with RESH on WhatsApp"
      className="group fixed right-4 bottom-4 z-30 flex h-12 items-center gap-2 rounded-full bg-whatsapp-deep pr-4 pl-3.5 text-ivory shadow-lg shadow-charcoal/15 transition-all duration-300 ease-luxe hover:bg-[#0c6535] sm:right-6 sm:bottom-6"
    >
      <MessageCircle className="size-5" strokeWidth={1.75} aria-hidden />
      <span className="text-xs font-medium tracking-wide">Chat with us</span>
    </a>
  );
}
