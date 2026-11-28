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

  // Automatisch abhaken, sobald der Fakt beim Runterscrollen komplett zu sehen war (nicht nur angeschnitten)
  useEffect(() => {
    const el = ref.current;
    if (!fact || read || !el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (entry.intersectionRatio >= 0.99) timer = setTimeout(() => setTaskDone("fact", true), 1200);
      },
      { threshold: [0, 0.5, 0.99, 1] },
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
/** Komplimente: etwas Nettes über dich */
const COMPLIMENTS = [
  "Dein Lächeln ist heute genau das, was jemand braucht.",
  "Du machst München jeden Tag ein bisschen schöner.",
  "Deine gute Laune steckt heute jemanden an, ohne dass du es merkst.",
  "Dein Servus macht heute irgendwem den Morgen schöner.",
  "Jemand denkt heute an dich und lächelt dabei.",
  "Deine Freundlichkeit ist heute genau das, was die Stadt braucht.",
  "Dein Lachen ist heute das schönste Geräusch in deinem Viertel.",
  "Deine Geduld macht heute für jemanden einen großen Unterschied.",
  "Mit dir wird heute ein ganz normaler Moment besonders.",
  "Dein Blick für Kleinigkeiten macht heute jemanden glücklich.",
  "Deine Wärme merkt heute jemand, auch wenn er es nicht sagt.",
  "Dein Zuhören ist heute ein Geschenk für jemanden.",
  "Deine Energie bringt heute Farbe in einen grauen Tag.",
  "Dass du da bist, macht heute jemandem Mut.",
  "Deine kleine Hilfe ist heute für jemanden eine große.",
  "Dein Lächeln in der U-Bahn rettet heute jemandem den Tag.",
];

/** Affirmationen: ein Satz für dich selbst */
const AFFIRMATIONS = [
  "Ich muss heute nicht perfekt sein. Ich bin gut so.",
  "Ich darf stolz sein auf das, was ich schon geschafft habe.",
  "Kleine Schritte zählen. Auch meine von heute.",
  "Ich bin mutiger, als ich mich fühle.",
  "Ich darf langsam machen. Die Isar fließt auch nicht schneller.",
  "Ich bin nicht allein. Die ganze Stadt ist um mich herum.",
  "Ich atme tief durch. Ich mache das gut.",
  "Fehler sind okay. Sie zeigen, dass ich was probiere.",
  "Ich freue mich heute über Kleinigkeiten.",
  "Ich verdiene all das Gute, das mir passiert.",
  "Ich bin genug, genau so wie ich bin.",
  "Ich gönne mir heute eine Pause. Ich hab sie verdient.",
  "Es passt scho – und ich pass auch.",
  "Ich gehe Schritt für Schritt, wie auf dem Weg zum Monopteros.",
  "Heute ist mein Tag. Und morgen auch.",
  "Ich darf Nein sagen und auf mich achten.",
];

export function DailyAffirmation() {
  const day = Math.floor(new Date(todayMunich()).getTime() / 86400000);
  const [offset, setOffset] = useState(0);
  const compliment = COMPLIMENTS[(day + offset) % COMPLIMENTS.length];
  // andere Schrittweite, damit nicht immer dieselben Paare kommen
  const affirmation = AFFIRMATIONS[(day * 7 + offset * 3) % AFFIRMATIONS.length];

  return (
    <section
      className="relative flex flex-col gap-3.5 overflow-hidden rounded-[22px] p-4 text-[#15161A]"
      style={{ background: "linear-gradient(135deg, #FFF4BF 0%, #FFE1D2 100%)" }}
    >
      <span aria-hidden="true" className="absolute -top-8 -right-6 size-28 rounded-full bg-[#FFE600]/40" />
      <span aria-hidden="true" className="absolute -bottom-10 -left-8 size-24 rounded-full bg-white/50" />

      <div className="relative grid grid-cols-2 gap-2.5">
        <div key={`c${offset}`} className="minga-reveal flex flex-col gap-1.5 rounded-2xl bg-white/70 p-3" aria-live="polite">
          <span className="text-[12px] font-semibold text-[#8A5A00]">Kompliment für dich</span>
          <p className="font-display text-[16px] leading-snug font-semibold">{compliment}</p>
        </div>
        <div key={`a${offset}`} className="minga-reveal flex flex-col gap-1.5 rounded-2xl bg-white/70 p-3">
          <span className="text-[12px] font-semibold text-[#8A5A00]">Sag&apos;s dir selbst</span>
          <p className="text-[15px] leading-snug font-semibold">„{affirmation}“</p>
        </div>
      </div>

      <button
        onClick={() => setOffset((o) => o + 1)}
        className="relative flex min-h-11 items-center gap-1.5 self-start rounded-full bg-white/80 px-4 text-[14px] font-bold text-[#8A5A00] transition active:scale-95"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
          <path d="M21 3v5h-5" />
        </svg>
        Neue Sprüche
      </button>
    </section>
  );
}
