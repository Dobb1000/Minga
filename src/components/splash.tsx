"use client";

import { useEffect, useState } from "react";

/**
 * Startbildschirm: Hintergrund + „m.“-Logo in der Mitte.
 * Wird schon vom Server mitgeschickt (sichtbar, während die App lädt) und verschwindet
 * eine Sekunde nach dem Start mit kurzem Ausblenden. Nur beim Öffnen der App, nicht beim Seitenwechsel.
 */
export function Splash() {
  const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");

  useEffect(() => {
    const fade = setTimeout(() => setPhase("fade"), 1000);
    const gone = setTimeout(() => setPhase("gone"), 1350);
    return () => {
      clearTimeout(fade);
      clearTimeout(gone);
    };
  }, []);

  if (phase === "gone") return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#F3F5F8] transition-opacity duration-300 ${
        phase === "fade" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <style>{`@keyframes minga-splash{0%{opacity:0;transform:scale(.85)}100%{opacity:1;transform:scale(1)}}`}</style>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/icons/icon-512.png"
        alt=""
        width={112}
        height={112}
        className="size-28 rounded-[28px] shadow-xl motion-safe:animate-[minga-splash_450ms_ease-out_both]"
      />
    </div>
  );
}
