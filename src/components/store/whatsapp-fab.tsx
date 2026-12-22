"use client";

import { MessageCircle } from "lucide-react";

export function WhatsAppFab() {
  const number = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "910000000000").replace(/\D/g, "");
  const href = `https://wa.me/${number}?text=${encodeURIComponent(
    "Hi ModGrid! I want to check fitment for my car (Udupi/Manipal/Mangalore).",
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with ModGrid on WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex h-12 items-center gap-2 rounded-full border border-[#10b981]/40 bg-[#0a251c] px-4 text-xs font-semibold text-[#34d399] shadow-lg transition-transform hover:scale-[1.03]"
    >
      <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">WhatsApp Fitment Help</span>
    </a>
  );
}
