"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Home, Users, MessageCircle, Swords, UsersRound } from "lucide-react";

const items = [
  { href: "/", label: "Home", icon: Home },
  { href: "/mentors", label: "Mentors", icon: Users },
  { href: "/chat", label: "Coach", icon: MessageCircle },
  { href: "/challenges", label: "Quests", icon: Swords },
  { href: "/council", label: "Council", icon: UsersRound },
];

export function BottomNav() {
  const pathname = usePathname();
  if (pathname.startsWith("/onboarding")) return null;

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-50 border-t border-parchment-100/10 bg-ink-950/90 backdrop-blur-xl pb-safe"
      aria-label="Main"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around px-2 pt-2 pb-3">
        {items.map(({ href, label, icon: Icon }) => {
          const active =
            href === "/"
              ? pathname === "/"
              : pathname === href || pathname.startsWith(href + "/");
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                className={cn(
                  "flex flex-col items-center gap-0.5 py-1 text-[10px] font-medium transition-colors",
                  active ? "text-amber-400" : "text-parchment-100/45 hover:text-parchment-100/80"
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon
                  className={cn("h-5 w-5", active && "drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]")}
                  strokeWidth={active ? 2.4 : 1.8}
                />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
