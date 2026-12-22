import { ShieldCheck, AlertTriangle, Compass, HelpCircle } from "lucide-react";
import type { LegalStatus } from "@/lib/types";
import { getVerifiedLegalStatus } from "@/lib/legal/guardrails";
import { cn } from "@/lib/utils";

interface LegalStatusBadgeProps {
  legalStatus: LegalStatus | null;
  verifiedAt: string | null;
  className?: string;
}

export function LegalStatusBadge({
  legalStatus,
  verifiedAt,
  className,
}: LegalStatusBadgeProps) {
  const status = getVerifiedLegalStatus(legalStatus, verifiedAt);

  if (status === "road_legal") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-[#10b981]/30 bg-[var(--color-legal-ok-bg)] px-2.5 py-1 text-[11px] font-semibold text-[#34d399]",
          className,
        )}
      >
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Road Legal
      </span>
    );
  }

  if (status === "needs_rto_approval") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-[#f59e0b]/35 bg-[var(--color-legal-warn-bg)] px-2.5 py-1 text-[11px] font-semibold text-[#fbbf24]",
          className,
        )}
      >
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Needs RTO Approval
      </span>
    );
  }

  if (status === "off_road_only") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-[#ef4444]/35 bg-[var(--color-legal-offroad-bg)] px-2.5 py-1 text-[11px] font-semibold text-[#f87171]",
          className,
        )}
      >
        <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Off-Road Only
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-neutral-badge-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-neutral-badge)]",
        className,
      )}
    >
      <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Pending Review
    </span>
  );
}
