"use client";

import * as React from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Sophisticated ambient light backdrop with restrained blue/violet/teal radial gradients
 * and an ultra-light SVG noise grain for tactile glass depth.
 */
export function AmbientBackdrop({
  className,
  intensity = "normal",
}: {
  className?: string;
  intensity?: "subtle" | "normal";
}) {
  const opacityClass = intensity === "subtle" ? "opacity-65" : "opacity-100";

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-0 -z-10 overflow-hidden",
        opacityClass,
        className
      )}
    >
      {/* Top-left electric blue ambient glow */}
      <div
        className="absolute -left-32 -top-36 h-[520px] w-[520px] rounded-full blur-[110px]"
        style={{
          background:
            "radial-gradient(circle, rgba(83, 109, 254, 0.16) 0%, rgba(83, 109, 254, 0) 72%)",
        }}
      />

      {/* Top-right soft violet ambient glow */}
      <div
        className="absolute -right-28 top-12 h-[540px] w-[540px] rounded-full blur-[120px]"
        style={{
          background:
            "radial-gradient(circle, rgba(139, 92, 246, 0.13) 0%, rgba(139, 92, 246, 0) 72%)",
        }}
      />

      {/* Lower-center muted teal light balance */}
      <div
        className="absolute bottom-[-180px] left-1/2 h-[480px] w-[680px] -translate-x-1/2 rounded-full blur-[120px]"
        style={{
          background:
            "radial-gradient(circle, rgba(121, 169, 156, 0.11) 0%, rgba(121, 169, 156, 0) 72%)",
        }}
      />

      {/* Subtle architectural dot matrix */}
      <div
        className="absolute inset-0 opacity-[0.28] dark:opacity-[0.14]"
        style={{
          backgroundImage: "radial-gradient(rgba(119, 124, 133, 0.28) 1px, transparent 1px)",
          backgroundSize: "30px 30px",
          maskImage:
            "radial-gradient(ellipse 80% 70% at 50% 25%, #000 35%, transparent 100%)",
        }}
      />

      {/* Very light noise texture */}
      <svg className="absolute inset-0 h-full w-full opacity-[0.025] dark:opacity-[0.035]">
        <filter id="slyvora-noise">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.8"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#slyvora-noise)" />
      </svg>
    </div>
  );
}

export interface GlassSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "subtle" | "default" | "elevated";
  interactive?: boolean;
  selected?: boolean;
  spotlight?: boolean;
}

/**
 * Reusable layered Glassmorphism surface component.
 * Supports subtle/default/elevated blur tiers, selected blue/violet ring glow,
 * and an optional lightweight cursor-following radial highlight.
 */
export const GlassSurface = React.forwardRef<HTMLDivElement, GlassSurfaceProps>(
  (
    {
      className,
      variant = "default",
      interactive = false,
      selected = false,
      spotlight = false,
      onMouseMove,
      children,
      ...props
    },
    ref
  ) => {
    const prefersReducedMotion = useReducedMotion();
    const [cursor, setCursor] = React.useState<{ x: number; y: number } | null>(null);

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
      onMouseMove?.(e);
      if (!spotlight || prefersReducedMotion) return;
      const rect = e.currentTarget.getBoundingClientRect();
      setCursor({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    };

    const variantClass =
      variant === "elevated"
        ? "glass-surface-elevated"
        : variant === "subtle"
        ? "glass-surface-subtle"
        : "glass-surface";

    return (
      <div
        ref={ref}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => spotlight && setCursor(null)}
        className={cn(
          "relative rounded-[18px] transition-all duration-200",
          variantClass,
          interactive && "hover:-translate-y-0.5 hover:border-primary/40",
          selected && "glass-selected",
          className
        )}
        {...props}
      >
        {spotlight && cursor && !prefersReducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200"
            style={{
              background: `radial-gradient(320px circle at ${cursor.x}px ${cursor.y}px, rgba(83, 109, 254, 0.09), rgba(139, 92, 246, 0.04) 45%, transparent 72%)`,
            }}
          />
        )}
        {children}
      </div>
    );
  }
);
GlassSurface.displayName = "GlassSurface";
