import { Camera, CircleCheckBig, Droplet, History, ListOrdered, Settings, TrendingUp, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; mobile: "tab" | "top" };

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Today", icon: CircleCheckBig, mobile: "tab" },
  { href: "/routines", label: "Routines", icon: ListOrdered, mobile: "tab" },
  { href: "/products", label: "Products", icon: Droplet, mobile: "tab" },
  { href: "/calendar", label: "History", icon: History, mobile: "tab" },
  { href: "/insights", label: "Insights", icon: TrendingUp, mobile: "tab" },
  { href: "/photos", label: "Photos", icon: Camera, mobile: "top" },
  { href: "/settings", label: "Settings", icon: Settings, mobile: "top" },
];

export function isActive(pathname: string, href: string) {
  if (href === "/calendar") return pathname.startsWith("/calendar") || pathname.startsWith("/daily");
  return pathname === href || pathname.startsWith(`${href}/`);
}
