import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, suppressHydrationWarning = true, ...props }, ref) => {
    return (
      <input
        type={type}
        suppressHydrationWarning={suppressHydrationWarning}
        className={cn(
          "flex h-9 w-full rounded-xl border border-border bg-surface/80 px-3 py-1.5 text-sm text-foreground backdrop-blur-sm transition-colors placeholder:text-muted/70 focus-visible:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";
