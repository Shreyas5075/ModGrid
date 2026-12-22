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
          "inline-flex items-center gap-1.5 rounded-full border border-[#10b981]/35 bg-[#0a251c] px-2.5 py-1 text-[11px] font-semibold text-[#34d399]",
          className,
        )}
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{compact ? "Fits your car" : match.label}</span>
        {!compact && match.requires_drilling && (
          <span className="ml-1 rounded bg-[#f59e0b]/20 px-1.5 py-0.5 text-[10px] text-[#fbbf24]">
            Drilling note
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
          "inline-flex items-center gap-1.5 rounded-full border border-[#38bdf8]/30 bg-[#0b1f2c] px-2.5 py-1 text-[11px] font-semibold text-[#7dd3fc]",
          className,
        )}
      >
        <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{compact ? "Universal fit" : match.label}</span>
      </span>
    );
  }

  if (match.status === "does_not_fit") {
    return (
      <span
        data-testid="fitment-badge"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-[#ef4444]/35 bg-[#2b1012] px-2.5 py-1 text-[11px] font-semibold text-[#f87171]",
          className,
        )}
      >
        <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{compact ? "Does not fit" : match.label}</span>
      </span>
    );
  }

  return (
    <span
      data-testid="fitment-badge"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border-strong)] bg-[#1c222b] px-2.5 py-1 text-[11px] font-semibold text-[#cbd5e1]",
        className,
      )}
    >
      {match.label === "Fitment not verified" ? (
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#fbbf24]" aria-hidden="true" />
      ) : (
        <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{match.label}</span>
    </span>
  );
}
