import { CheckCircle2, AlertTriangle, XCircle, HelpCircle, Globe } from "lucide-react";
import type { FitmentMatchResult } from "@/lib/fitment/types";
import { cn } from "@/lib/utils";

export function FitmentBadge({
  match,
  compact = false,
  className,
}: {
  match: FitmentMatchResult;
  compact?: boolean;
  className?: string;
}) {
  if (match.status === "fits" || match.status === "fits_with_notes") {
    return (
      <span
        data-testid="fitment-badge"
        className={cn(
          "inline-flex items-center gap-1 rounded-[1px] border border-[#5cd68d]/35 bg-[var(--color-legal-ok-bg)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.04em] text-[var(--color-legal-ok)]",
          className,
        )}
      >
        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{compact ? "Fits your car" : match.label}</span>
        {!compact && match.requires_drilling && (
          <span className="ml-1 border-l border-[#0e6f49]/30 pl-1.5 text-[9px] text-[var(--color-legal-warn)]">
            Drilling req.
          </span>
        )}
      </span>
    );
  }

  if (match.status === "universal") {
    return (
      <span
        data-testid="fitment-badge"
        className={cn(
          "inline-flex items-center gap-1 rounded-[1px] border border-[#60a5fa]/35 bg-[#122030] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.04em] text-[#93c5fd]",
          className,
        )}
      >
        <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{compact ? "Universal fit" : match.label}</span>
      </span>
    );
  }

  if (match.status === "does_not_fit") {
    return (
      <span
        data-testid="fitment-badge"
        className={cn(
          "inline-flex items-center gap-1 rounded-[1px] border border-[#f2746c]/35 bg-[var(--color-legal-offroad-bg)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.04em] text-[var(--color-legal-offroad)]",
          className,
        )}
      >
        <XCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{compact ? "Does not fit" : match.label}</span>
      </span>
    );
  }

  return (
    <span
      data-testid="fitment-badge"
      className={cn(
        "inline-flex items-center gap-1 rounded-[1px] border border-[var(--color-border-strong)] bg-[var(--color-neutral-badge-bg)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.04em] text-[var(--color-text-secondary)]",
        className,
      )}
    >
      {match.label === "Fitment not verified" ? (
        <AlertTriangle className="h-3 w-3 shrink-0 text-[var(--color-legal-warn)]" aria-hidden="true" />
      ) : (
        <HelpCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span>{match.label}</span>
    </span>
  );
}
