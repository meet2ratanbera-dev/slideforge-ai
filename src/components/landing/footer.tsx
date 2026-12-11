import Link from "next/link";
import { BRAND } from "@/config/brand";
import { BrandLogo } from "@/components/brand-logo";

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#10131D] py-14 text-[#F8FAFC]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#536DFE]/45 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-[110px]"
        style={{ background: "radial-gradient(circle, rgba(83,109,254,0.14) 0%, transparent 70%)" }}
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandLogo tone="light" />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#A1A1AA]">
              {BRAND.tagline} {BRAND.description}
            </p>
            <p className="mt-4 font-mono text-xs text-[#A1A1AA]/80">
              © {new Date().getFullYear()} {BRAND.copyrightHolder}. All rights reserved.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F8FAFC]">
                Product
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-[#A1A1AA]">
                <li>
                  <Link href="/#product" className="transition-colors hover:text-[#F8FAFC]">
                    Overview
                  </Link>
                </li>
                <li>
                  <Link href="/#how-it-works" className="transition-colors hover:text-[#F8FAFC]">
                    How It Works
                  </Link>
                </li>
                <li>
                  <Link href="/#features" className="transition-colors hover:text-[#F8FAFC]">
                    Visual Intelligence
                  </Link>
                </li>
                <li>
                  <Link href="/templates" className="transition-colors hover:text-[#F8FAFC]">
                    Templates
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F8FAFC]">
                Platform
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-[#A1A1AA]">
                <li>
                  <Link href="/#pricing" className="transition-colors hover:text-[#F8FAFC]">
                    Pricing (INR)
                  </Link>
                </li>
                <li>
                  <Link href="/#faq" className="transition-colors hover:text-[#F8FAFC]">
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link href="/create" className="transition-colors hover:text-[#F8FAFC]">
                    Create Presentation
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="transition-colors hover:text-[#F8FAFC]">
                    Workspace
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F8FAFC]">
                Account
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-[#A1A1AA]">
                <li>
                  <Link href="/auth/login" className="transition-colors hover:text-[#F8FAFC]">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link href="/auth/signup" className="transition-colors hover:text-[#F8FAFC]">
                    Get Started
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard/settings" className="transition-colors hover:text-[#F8FAFC]">
                    Billing &amp; Settings
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
