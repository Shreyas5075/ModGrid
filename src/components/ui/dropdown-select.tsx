"use client";

import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DropdownOption {
  value: string;
  label: string;
  sublabel?: string;
}

interface DropdownSelectProps {
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  disabled?: boolean;
}

const EMPTY_SENTINEL = "__modgrid_all__";

export function DropdownSelect({
  id,
  value,
  onValueChange,
  options,
  placeholder = "Select…",
  ariaLabel,
  className,
  disabled,
}: DropdownSelectProps) {
  const internalValue = value === "" ? EMPTY_SENTINEL : value;

  return (
    <SelectPrimitive.Root
      value={internalValue}
      onValueChange={(next) => onValueChange(next === EMPTY_SENTINEL ? "" : next)}
      disabled={disabled}
    >
      <SelectPrimitive.Trigger
        id={id}
        aria-label={ariaLabel}
        className={cn(
          "inline-flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg-base)] px-3.5 py-2 text-left text-sm text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-text-muted)]/60 focus:border-[var(--color-accent)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 data-[placeholder]:text-[var(--color-text-muted)] cursor-pointer",
          className,
        )}
      >
        <span className="truncate">
          <SelectPrimitive.Value placeholder={placeholder} />
        </span>
        <SelectPrimitive.Icon asChild>
          <ChevronDown className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          className="z-[100] max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-[var(--color-border-strong)] bg-[#141921] text-[var(--color-text-primary)] shadow-[0_20px_60px_rgba(0,0,0,0.65)] backdrop-blur-xl"
        >
          <SelectPrimitive.Viewport className="p-1.5">
            {options.map((opt) => {
              const itemVal = opt.value === "" ? EMPTY_SENTINEL : opt.value;
              return (
                <SelectPrimitive.Item
                  key={itemVal}
                  value={itemVal}
                  className="relative flex cursor-pointer select-none items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm outline-none transition-colors data-[highlighted]:bg-[var(--color-bg-hover)] data-[state=checked]:bg-[var(--color-accent)]/12 data-[state=checked]:text-[var(--color-accent)]"
                >
                  <div className="min-w-0">
                    <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                    {opt.sublabel && (
                      <p className="truncate text-[11px] text-[var(--color-text-muted)]">
                        {opt.sublabel}
                      </p>
                    )}
                  </div>
                  <SelectPrimitive.ItemIndicator className="shrink-0">
                    <Check className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              );
            })}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
