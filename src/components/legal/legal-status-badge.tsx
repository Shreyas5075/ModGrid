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
          "inline-flex items-center gap-1 rounded-[1px] border border-[#0e6f49]/40 bg-[var(--color-legal-ok-bg)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--color-legal-ok)]",
          className,
        )}
      >
        <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
        Road Legal
      </span>
    );
  }

  if (status === "needs_rto_approval") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-[1px] border border-[#915300]/40 bg-[var(--color-legal-warn-bg)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--color-legal-warn)]",
          className,
        )}
      >
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
        Needs RTO Approval
      </span>
    );
  }

  if (status === "off_road_only") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-[1px] border border-[#a81e16]/40 bg-[var(--color-legal-offroad-bg)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--color-legal-offroad)]",
          className,
        )}
      >
        <Compass className="h-3 w-3 shrink-0" aria-hidden="true" />
        Off-Road Only
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-[1px] border border-[var(--color-border-strong)] bg-[var(--color-neutral-badge-bg)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--color-neutral-badge)]",
        className,
      )}
    >
      <HelpCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
      Pending Review
    </span>
  );
}
