"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CirclePlus, Flame, House, MapPin, Star, User } from "lucide-react";
import type { ReactNode } from "react";
import { useAuth } from "./auth-provider";
import { effectiveStreak } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Feed", icon: House },
  { href: "/viertel", label: "Im Viertel", icon: MapPin },
  { href: "/post", label: "Moment", icon: CirclePlus },
  { href: "/profil", label: "Profil", icon: User },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { profile } = useAuth();
  const isAuthPage = pathname.startsWith("/login");

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="sticky top-0 z-20 flex items-center justify-between bg-[#fbf8f3]/90 px-5 py-4 backdrop-blur">
        <Link href="/" className="font-display text-3xl font-semibold tracking-tight">
          minga<span className="text-sky-600">.</span>
        </Link>
        {profile && !isAuthPage && (
          <div className="flex items-center gap-2 text-sm font-semibold">
            <span className="flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1 text-orange-700">
              <Flame className="size-4" />
              {effectiveStreak(profile.streak, profile.last_post_date)}
            </span>
            <span className="flex items-center gap-1 rounded-full bg-sky-100 px-3 py-1 text-sky-700">
              <Star className="size-4" />
              {profile.points}
            </span>
          </div>
        )}
      </header>

      <main className="flex flex-1 flex-col px-4 pb-28">{children}</main>

      {!isAuthPage && (
        <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
          <ul className="grid grid-cols-4">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={`flex flex-col items-center gap-1 py-3 text-xs font-medium ${
                      active ? "text-sky-600" : "text-stone-500"
                    }`}
                  >
                    <Icon className={href === "/post" ? "size-7" : "size-5"} />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
