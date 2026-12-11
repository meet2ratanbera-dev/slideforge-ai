import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.99]",
  {
    variants: {
      variant: {
        default:
          "bg-gradient-to-r from-[#536DFE] to-[#6E64FA] text-white shadow-[0_6px_20px_rgba(83,109,254,0.26)] hover:brightness-105 hover:shadow-[0_8px_24px_rgba(83,109,254,0.34)]",
        secondary:
          "glass-surface-subtle text-foreground hover:border-primary/40",
        outline:
          "glass-surface-subtle text-foreground hover:bg-surface hover:border-primary/40",
        ghost:
          "text-muted hover:text-foreground hover:bg-black/5 dark:hover:bg-white/10",
        destructive:
          "bg-destructive text-white hover:bg-destructive/90 shadow-sm",
        teal:
          "bg-secondary text-secondary-foreground hover:bg-secondary/90 shadow-sm",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-lg px-3 text-xs",
        lg: "h-11 rounded-xl px-5 text-sm",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, suppressHydrationWarning = true, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        suppressHydrationWarning={suppressHydrationWarning}
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
