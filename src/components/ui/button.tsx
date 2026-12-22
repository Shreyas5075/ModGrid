import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[2px] text-xs font-semibold uppercase tracking-[0.08em] transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-45 min-h-[44px] px-5",
  {
    variants: {
      variant: {
        primary:
          "bg-[var(--color-bg-carbon)] text-white hover:bg-[var(--color-accent)]",
        accent:
          "bg-[var(--color-accent)] text-white hover:bg-[var(--color-accent-hover)]",
        secondary:
          "bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] border border-[var(--color-border-strong)] hover:border-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)]",
        outline:
          "border border-[var(--color-border-strong)] bg-transparent text-[var(--color-text-primary)] hover:border-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)]",
        ghost:
          "bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-elevated)]",
        danger:
          "bg-[var(--color-legal-offroad-bg)] text-[var(--color-legal-offroad)] border border-[var(--color-legal-offroad)]/40 hover:bg-[var(--color-accent)] hover:text-white",
      },
      size: {
        sm: "min-h-[36px] px-3.5 text-[11px]",
        md: "min-h-[44px] px-5 text-xs",
        lg: "min-h-[50px] px-7 text-xs",
        icon: "h-11 w-11 min-h-[44px] px-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
