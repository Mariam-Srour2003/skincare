"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, Droplets, LineChart, ListChecks, LogOut, Settings, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { TimezoneSync } from "@/components/layout/timezone-sync";

const links = [
  { href: "/dashboard", label: "Today", icon: Sparkles, match: ["/dashboard"] },
  { href: "/calendar", label: "Calendar", icon: CalendarDays, match: ["/calendar", "/daily"] },
  { href: "/progress", label: "Progress", icon: LineChart, match: ["/progress"] },
  { href: "/routines", label: "Routines", icon: ListChecks, match: ["/routines"] },
  { href: "/products", label: "Products", icon: Droplets, match: ["/products"] },
];

export function AppShell({ children, userName, timezone }: { children: React.ReactNode; userName: string; timezone: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const isActive = (match: string[]) => match.some((m) => pathname.startsWith(m));

  const logout = async () => {
    const res = await fetch("/api/auth/logout", { method: "POST" });
    if (res.ok) {
      router.push("/login");
      router.refresh();
    } else {
      toast.error("Could not log out. Check your connection.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <TimezoneSync savedTimezone={timezone} />
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-pink-400 text-white shadow-sm">
              <Sparkles className="h-5 w-5" aria-hidden />
            </span>
            <span className="leading-tight">
              <span className="section-title block text-lg text-slate-900">Skincare Tracker</span>
              <span className="block text-xs text-slate-500">Hi, {userName.split(" ")[0]}</span>
            </span>
          </Link>

          <nav className="hidden gap-1 md:flex" aria-label="Main">
            {links.map(({ href, label, icon: Icon, match }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                  isActive(match) ? "bg-sky-50 text-sky-700" : "text-slate-600 hover:bg-slate-100",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1">
            <Link
              href="/settings"
              aria-label="Settings"
              className={cn(
                "rounded-xl p-2 transition-colors",
                pathname.startsWith("/settings") ? "bg-sky-50 text-sky-700" : "text-slate-600 hover:bg-slate-100",
              )}
            >
              <Settings className="h-5 w-5" />
            </Link>
            <button type="button" onClick={logout} aria-label="Log out" className="rounded-xl p-2 text-slate-600 transition-colors hover:bg-slate-100">
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 sm:px-6 md:pb-10">{children}</main>

      <nav
        aria-label="Main"
        className="pb-safe fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/95 px-2 pt-1 backdrop-blur md:hidden dark:bg-slate-900/95"
      >
        <div className="mx-auto flex max-w-md justify-between">
          {links.map(({ href, label, icon: Icon, match }) => {
            const active = isActive(match);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors",
                  active ? "text-sky-600" : "text-slate-500",
                )}
              >
                <Icon className={cn("h-5 w-5", active && "stroke-[2.5]")} aria-hidden />
                {label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
