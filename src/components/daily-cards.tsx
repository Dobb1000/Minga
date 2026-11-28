"use client";

import { useEffect, useState } from "react";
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

  if (!fact) return null;

  return (
    <section className="flex flex-col gap-3 rounded-[22px] bg-white p-4">
      <div className="text-[13px] font-semibold text-[#555B66]">Fakt des Tages</div>
      <p className="text-[17px] leading-snug font-semibold">{fact.text}</p>
      {fact.source && <div className="text-[13px] text-[#555B66]">Quelle: {fact.source}</div>}
      <button
        onClick={() => setTaskDone("fact", !read)}
        aria-pressed={read}
        className={`min-h-11 rounded-full px-4 text-[15px] font-bold transition ${
          read ? "bg-[#DFF2E8] text-[#12513A]" : "bg-[#FFC81E] text-[#15161A]"
        }`}
      >
        {read ? "Gelesen ✓" : "Gelesen"}
      </button>
    </section>
  );
}