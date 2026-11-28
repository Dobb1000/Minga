"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { districtShort } from "@/lib/districts";
import { useAuth } from "./auth-provider";
import { Avatar } from "./avatar";
import { useDistrict } from "./district-provider";
import { DistrictPicker } from "./district-picker";
import { IconPin, NavMoment, NavNeues, NavStart, NavWunder } from "./icons";

const NAV = [
  { href: "/", label: "Start", Icon: NavStart },
  { href: "/neues", label: "Neues", Icon: NavNeues },
  { href: "/wunder", label: "Stadtwunder", Icon: NavWunder },
  { href: "/moment", label: "Moment", Icon: NavMoment },
];

/** Vollbild-Screens ohne Header und Bottom-Navigation */
const FULLSCREEN = ["/login", "/registrieren", "/profil", "/einstellungen"];
/** Diese Seiten gehen auch ohne Login – alles andere leitet zum Login */
const PUBLIC = ["/login", "/registrieren"];

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { districtId, openPicker } = useDistrict();
  const router = useRouter();
  const { session, profile, loading } = useAuth();
  const fullscreen = FULLSCREEN.some((p) => pathname.startsWith(p));
  const isPublic = PUBLIC.some((p) => pathname.startsWith(p));
  const blocked = !isPublic && (loading || !session);

  // Login-Pflicht: nicht angemeldet → Login
  useEffect(() => {
    if (!loading && !session && !isPublic) router.replace("/login");
  }, [loading, session, isPublic, router]);

  return (
    <div className="relative mx-auto flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-[#F3F5F8] sm:my-4 sm:h-[calc(100dvh-2rem)] sm:max-h-[900px] sm:rounded-[40px] sm:shadow-2xl">
      {blocked ? (
        <div className="flex flex-1 items-center justify-center">
          <span className="font-display animate-pulse text-[40px] font-extrabold">
            minga<span className="text-[#E0A800]">.</span>
          </span>
        </div>
      ) : fullscreen ? (
        <main className="flex-1 overflow-x-hidden overflow-y-auto">{children}</main>
      ) : (
        <>
          <header className="flex items-center justify-between gap-2 px-5 pt-5 pb-3">
            <Link href="/" className="font-display text-[30px] leading-none font-extrabold tracking-[-0.5px]">
              minga<span className="text-[#E0A800]">.</span>
            </Link>
            <div className="flex items-center gap-2">
              <button
                onClick={openPicker}
                className="flex min-h-10 items-center gap-[5px] rounded-full border border-[#D5DAE1] bg-white px-3 text-[13px] font-semibold"
              >
                <IconPin />
                {districtShort(districtId)}
              </button>
              <Link
                href="/profil"
                aria-label="Mein Profil"
                className="rounded-full"
              >
                <Avatar loggedIn={!!session} name={profile?.name} path={profile?.avatar_path} size={44} />
              </Link>
            </div>
          </header>

          <main id="main" className="flex flex-1 flex-col gap-3.5 overflow-x-hidden overflow-y-auto px-4 pt-1 pb-5">
            {children}
          </main>

          <nav
            aria-label="Hauptnavigation"
            className="grid grid-cols-4 gap-1 border-t border-[#E1E5EB] bg-white px-2.5 pt-2 pb-[max(22px,env(safe-area-inset-bottom))]"
          >
            {NAV.map(({ href, label, Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-14 flex-col items-center gap-1 rounded-[14px] pt-1.5 text-xs ${
                    active ? "bg-[#FFC81E] font-bold" : "font-medium"
                  }`}
                >
                  <Icon />
                  {label}
                </Link>
              );
            })}
          </nav>
        </>
      )}

      <DistrictPicker allowOnboarding={!fullscreen && !blocked} />
    </div>
  );
}
