import { MessageCircle } from "lucide-react";
import { buildAgencyWhatsAppUrl } from "@/lib/defaults";

export function WhatsAppFloat() {
  return (
    <a
      href={buildAgencyWhatsAppUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white font-bold text-xs sm:text-sm shadow-xl hover:shadow-2xl transition transform hover:-translate-y-0.5"
    >
      <MessageCircle className="w-5 h-5 fill-current" />
      <span>Chat on WhatsApp</span>
    </a>
  );
}
