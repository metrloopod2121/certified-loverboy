"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderHeart, Map, User, type LucideIcon } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useT } from "@/hooks/useLang";
import { trackClientEvent } from "@/lib/clientAnalytics";
import type { StringKey } from "@/lib/i18n";

const LINKS: { href: string; labelKey: StringKey; icon: LucideIcon }[] = [
  { href: "/", labelKey: "navIdeas", icon: FolderHeart },
  { href: "/map", labelKey: "navMap", icon: Map },
  { href: "/profile", labelKey: "navProfile", icon: User },
];

export default function NavBar() {
  const auth = useAuth();
  const pathname = usePathname();
  const t = useT();

  if (auth.status !== "authorized") return null;
  // The place detail screen is a full-screen overlay (back button only, no tabbar).
  if (pathname.startsWith("/place/")) return null;

  return (
    <nav
      className="app-dock" aria-label={t("navIdeas")}
      style={{ marginBottom: "calc(var(--safe-bottom) + 12px)" }}
    >
      {LINKS.map((link) => {
        const active = pathname === link.href;
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={() => trackClientEvent("nav_click", { href: link.href })}
            aria-label={t(link.labelKey)}
            aria-current={active ? "page" : undefined}
            className={`dock-link ${active ? "is-active" : ""}`}
          >
            <Icon size={20} strokeWidth={2} />
            <span className="sr-only">{t(link.labelKey)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
