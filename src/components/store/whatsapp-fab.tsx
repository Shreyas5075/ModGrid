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
      className="fixed bottom-4 right-4 z-40 inline-flex h-11 items-center gap-2 rounded-[2px] border border-[#0e6f49] bg-[#0e6f49] px-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-white shadow-md transition-colors hover:bg-[#095035]"
    >
      <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">Fitment Desk</span>
    </a>
  );
}
