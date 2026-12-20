"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Brand } from "@/components/layout/brand";
import { NAV_ITEMS, isActive } from "@/components/layout/nav-items";

export function AppShell({ children, userName }: { children: React.ReactNode; userName: string }) {
  const pathname = usePathname();
  const router = useRouter();

  const logout = async () => {
    const res = await fetch("/api/auth/logout", { method: "POST" });
    if (res.ok) {
      router.push("/login");
      router.refresh();
    } else {
      toast.error("Couldn't log out. Check your connection and try again.");
    }
  };

  const initial = userName.trim().charAt(0).toUpperCase() || "?";

  return (
    <div className="min-h-screen md:grid md:grid-cols-[232px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-line bg-paper px-4 py-6 md:flex">
        <div className="px-2">
          <Brand />
        </div>
        <nav aria-label="Main" className="mt-8 flex flex-col gap-0.5">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-bold transition-colors",
                  active ? "bg-surface text-ink shadow-[inset_0_0_0_1px_var(--line)]" : "text-muted hover:bg-surface-2 hover:text-ink",
                )}
              >
                <Icon className={cn("size-[18px]", active && "text-sage")} aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex items-center gap-3 rounded-xl px-2 py-2">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sage-soft font-display font-bold text-sage-strong">
            {initial}
          </span>
          <span className="min-w-0 flex-1 truncate text-sm font-bold">{userName}</span>
          <button
            type="button"
            onClick={logout}
            title="Log out"
            className="grid size-9 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
          >
            <LogOut className="size-4" aria-hidden />
            <span className="sr-only">Log out</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper/90 px-4 py-2.5 backdrop-blur md:hidden">
          <Brand />
          <div className="flex items-center gap-1">
            {NAV_ITEMS.filter((i) => i.mobile === "top").map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "grid size-10 place-items-center rounded-full",
                    active ? "bg-surface-2 text-sage" : "text-muted hover:bg-surface-2",
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                  <span className="sr-only">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 sm:px-6 md:px-10 md:pb-16 md:pt-10">{children}</main>
      </div>

      {/* Mobile tab bar */}
      <nav
        aria-label="Main"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface/95 px-1 pt-1.5 backdrop-blur md:hidden"
      >
        {NAV_ITEMS.filter((i) => i.mobile === "tab").map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-bold",
                active ? "text-sage" : "text-muted",
              )}
            >
              <Icon className="size-[22px]" strokeWidth={active ? 2.4 : 1.8} aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
