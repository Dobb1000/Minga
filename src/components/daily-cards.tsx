"use client";

import { useEffect, useRef, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";
import { setTaskDone, useDailyDone } from "./daily-progress";

/** Heutiges Datum in München als YYYY-MM-DD */
function todayMunich() {
  return new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
}

/** Fakt des Tages (Tabelle "facts": id, text, source) – pro Tag ein anderer */
export function DailyFact() {
  const supabase = getSupabase();
  const [fact, setFact] = useState<{ text: string; source: string | null } | null>(null);
  const read = useDailyDone().includes("fact");
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    supabase
      .from("facts")
      .select("text, source")
      .order("id")
      .then(({ data }) => {
        const rows = (data ?? []) as { text: string; source: string | null }[];
        if (!rows.length) return;
        const dayNumber = Math.floor(new Date(todayMunich()).getTime() / 86400000);
        setFact(rows[dayNumber % rows.length]);
      });
  }, [supabase]);

  // Automatisch abhaken, sobald der Fakt beim Runterscrollen kurz ganz zu sehen war
  useEffect(() => {
    const el = ref.current;
    if (!fact || read || !el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (entry.intersectionRatio >= 0.8) timer = setTimeout(() => setTaskDone("fact", true), 1200);
      },
      { threshold: [0, 0.8] },
    );
    io.observe(el);
    return () => {
      clearTimeout(timer);
      io.disconnect();
    };
  }, [fact, read]);

  if (!fact) return null;

  return (
    <section ref={ref} className="flex flex-col gap-3 rounded-[22px] bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-[#555B66]">Fakt des Tages</span>
        {read && (
          <span className="minga-reveal rounded-full bg-[#DFF2E8] px-2.5 py-0.5 text-[12px] font-bold text-[#12513A]">
            Gelesen ✓
          </span>
        )}
      </div>
      <p className="text-[17px] leading-snug font-semibold">{fact.text}</p>
      {fact.source && <div className="text-[13px] text-[#555B66]">Quelle: {fact.source}</div>}
    </section>
  );
}