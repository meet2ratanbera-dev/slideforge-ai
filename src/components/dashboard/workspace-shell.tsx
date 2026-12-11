"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Cpu,
  CreditCard,
  FileText,
  FolderKanban,
  Globe2,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BRAND } from "@/config/brand";
import { createClient } from "@/lib/supabase/client";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { AmbientBackdrop } from "@/components/ui/glass";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/presentations", label: "My Presentations", icon: FolderKanban },
  { href: "/create", label: "Create New", icon: PlusCircle },
  { href: "/dashboard/templates", label: "Templates", icon: LayoutTemplate },
  { href: "/dashboard/research", label: "Research Library", icon: Globe2 },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function WorkspaceShell({
  userEmail,
  userName,
  isAdmin = false,
  supabaseConfigured = true,
  children,
}: {
  userEmail?: string | null;
  userName?: string | null;
  isAdmin?: boolean;
  supabaseConfigured?: boolean;
  children: React.ReactNode;
}) {
  const navItems = isAdmin
    ? [...NAV_ITEMS, { href: "/dashboard/admin/ai", label: "AI Configuration", icon: Cpu }]
    : NAV_ITEMS;
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const handleLogout = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    toast.success("Signed out.");
    router.push("/auth/login");
    router.refresh();
  };

  const activeNavLabel =
    navItems.find((item) =>
      item.exact ? pathname === item.href : pathname.startsWith(item.href)
    )?.label || "Workspace";

  const displayName = userName || `${BRAND.name} Creator`;
  const initial = (userName || userEmail || "S").charAt(0).toUpperCase();

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4 font-ui">
      <div>
        <div className="mb-6 flex items-center justify-between px-1">
          <BrandLogo href="/dashboard" />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="rounded-lg p-1 text-muted hover:bg-black/5 hover:text-foreground dark:hover:bg-white/10 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <Button asChild className="mb-6 w-full justify-start">
          <Link href="/create" onClick={() => setMobileOpen(false)}>
            <PlusCircle className="h-4 w-4" />
            <span>Create a Presentation</span>
          </Link>
        </Button>

        <nav aria-label="Workspace navigation" className="space-y-1">
          {navItems.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all",
                  active
                    ? "glass-surface-subtle glass-selected text-primary"
                    : "text-muted hover:bg-black/5 hover:text-foreground dark:hover:bg-white/10"
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-border pt-4">
        <div className="glass-surface-subtle mb-3 flex items-center gap-2.5 rounded-xl p-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#536DFE] to-[#8B5CF6] font-mono text-xs font-semibold text-white">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">{displayName}</p>
            <p className="truncate text-[11px] text-muted">{userEmail || "Local Preview"}</p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="flex-1 justify-start text-xs text-muted hover:text-foreground"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-screen bg-background text-foreground font-ui">
      <AmbientBackdrop intensity="subtle" />

      {/* Floating Glass Desktop Sidebar */}
      <aside className="hidden w-[272px] shrink-0 p-3 lg:block">
        <div className="glass-surface-elevated sticky top-3 h-[calc(100vh-1.5rem)] rounded-[22px]">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#0B0E17]/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <aside className="glass-surface-elevated relative z-10 m-2 w-64 rounded-[22px]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Translucent Top Navigation Bar (Desktop + Mobile) */}
        <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6 lg:px-8">
          <div className="glass-surface flex h-14 items-center justify-between rounded-2xl px-4">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
                className="lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </Button>
              <div className="lg:hidden">
                <BrandLogo href="/dashboard" compact />
              </div>
              <div className="hidden items-center gap-2 lg:flex">
                <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
                  Workspace
                </span>
                <span className="text-muted">/</span>
                <span className="text-sm font-semibold text-foreground">{activeNavLabel}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" asChild className="hidden sm:inline-flex">
                <Link href="/create">
                  <PlusCircle className="h-3.5 w-3.5 text-primary" />
                  <span>New Deck</span>
                </Link>
              </Button>

              <ThemeToggle />

              {/* Profile Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Open profile menu"
                    className="glass-surface-subtle inline-flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/40 cursor-pointer"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#536DFE] to-[#8B5CF6] font-mono text-[11px] font-semibold text-white">
                      {initial}
                    </span>
                    <span className="hidden max-w-[120px] truncate sm:inline">
                      {displayName}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2.5 py-2">
                    <p className="truncate text-xs font-semibold text-foreground">{displayName}</p>
                    <p className="truncate text-[11px] text-muted">{userEmail || "Local Preview"}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/settings">
                      <User className="h-4 w-4 text-primary" />
                      <span>Profile &amp; Settings</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/settings#billing">
                      <CreditCard className="h-4 w-4 text-secondary" />
                      <span>INR Plans &amp; Usage</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
                    <LogOut className="h-4 w-4" />
                    <span>Sign out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {!supabaseConfigured && (
          <div className="mx-3 mt-3 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 backdrop-blur-sm dark:text-amber-300 sm:mx-6 lg:mx-8">
            <FileText className="h-4 w-4 shrink-0" />
            <span>
              Supabase environment variables are not configured yet. Add{" "}
              <code>NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
              <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>, <code>GEMINI_API_KEY</code>, and{" "}
              <code>TAVILY_API_KEY</code> to <code>.env.local</code> for full persistence &amp; AI generation.
            </span>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
