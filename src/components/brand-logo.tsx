import Link from "next/link";
import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils";

/**
 * Abstract geometric Slyvora emblem inspired by layered knowledge planes,
 * visual structure, and clarity — no generic AI sparkles or robot icons.
 */
export function SlyvoraMark({
  className,
  size = 32,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-lg bg-[#111318] text-white ring-1 ring-black/10 dark:bg-[#1A1D24] dark:ring-white/10",
        className
      )}
      style={{ width: size, height: size }}
    >
      <svg
        width={Math.round(size * 0.62)}
        height={Math.round(size * 0.62)}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        {/* Top structured deck plane */}
        <path
          d="M4.5 10.5L16.5 4.5L27.5 10.5L15.5 16.5L4.5 10.5Z"
          fill="#536DFE"
        />
        {/* Mid synthesis plane */}
        <path
          d="M5 16.5L15.5 22L27 16.5"
          stroke="#79A99C"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Base presentation foundation */}
        <path
          d="M8.5 22.75L15.5 26.75L23.5 22.25"
          stroke="#F8F8F5"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.82"
        />
      </svg>
    </span>
  );
}

export function BrandLogo({
  href = "/",
  className,
  compact = false,
  tone = "auto",
}: {
  href?: string;
  className?: string;
  compact?: boolean;
  tone?: "auto" | "light" | "dark";
}) {
  const textTone =
    tone === "light"
      ? "text-[#F8F8F5]"
      : tone === "dark"
      ? "text-[#17191D]"
      : "text-foreground";

  return (
    <Link
      href={href}
      aria-label={`${BRAND.name} Home`}
      className={cn("inline-flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 rounded-md", className)}
    >
      <SlyvoraMark
        size={32}
        className="transition-transform duration-200 group-hover:scale-[1.04]"
      />
      {!compact && (
        <span className="flex items-center gap-2">
          <span
            className={cn(
              "font-display text-[17px] font-bold tracking-[0.06em] uppercase",
              textTone
            )}
          >
            {BRAND.wordmark}
          </span>
        </span>
      )}
    </Link>
  );
}
