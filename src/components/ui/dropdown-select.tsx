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
          "inline-flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[2px] border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-3.5 py-2 text-left text-xs font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-text-primary)] focus:border-[var(--color-text-primary)] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 data-[placeholder]:text-[var(--color-text-muted)] cursor-pointer",
          className,
        )}
      >
        <span className="truncate">
          <SelectPrimitive.Value placeholder={placeholder} />
        </span>
        <SelectPrimitive.Icon asChild>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          className="z-[100] max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-[2px] border border-[var(--color-text-primary)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] shadow-[0_14px_40px_rgba(16,18,20,0.16)]"
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((opt) => {
              const itemVal = opt.value === "" ? EMPTY_SENTINEL : opt.value;
              return (
                <SelectPrimitive.Item
                  key={itemVal}
                  value={itemVal}
                  className="relative flex cursor-pointer select-none items-center justify-between gap-3 rounded-[1px] px-3 py-2 text-xs font-medium outline-none transition-colors data-[highlighted]:bg-[var(--color-bg-elevated)] data-[state=checked]:bg-[var(--color-bg-carbon)] data-[state=checked]:text-white"
                >
                  <div className="min-w-0">
                    <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                    {opt.sublabel && (
                      <p className="truncate text-[10px] opacity-70">{opt.sublabel}</p>
                    )}
                  </div>
                  <SelectPrimitive.ItemIndicator className="shrink-0">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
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
