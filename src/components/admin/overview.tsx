"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";
import { fmt } from "@/lib/utils";
import { Panel } from "./ui";

type Overview = {
  users: number;
  users_today: number;
  moments: number;
  moments_today: number;
  moments_pending: number;
  hearts: number;
  challenge_today: number;
  news: number;
  moderation: boolean;
  districts: { name: string; n: number }[];
};

export function AdminOverview({ goTo }: { goTo: (tab: string) => void }) {
  const [o, setO] = useState<Overview | null>(null);

  useEffect(() => {
    getSupabase()
      .rpc("admin_overview")
      .then(({ data }) => setO(data as Overview));
  }, []);

  if (!o) return <div className="h-40 animate-pulse rounded-3xl bg-white" />;

  const max = Math.max(1, ...o.districts.map((d) => d.n));
  const tiles = [
    { label: "Nutzer", value: o.users, sub: `+${o.users_today} heute`, color: "#5B3FD1", tab: "users" },
    { label: "Momente", value: o.moments, sub: `${o.moments_today} heute`, color: "#B4235A", tab: "moments" },
    { label: "Warten auf Prüfung", value: o.moments_pending, sub: o.moderation ? "KI-Filter an" : "KI-Filter aus", color: "#A37800", tab: "moments" },
    { label: "Challenge heute", value: o.challenge_today, sub: "Teilnahmen", color: "#18794E", tab: "content" },
    { label: "Herzen", value: o.hearts, sub: "insgesamt", color: "#B4235A", tab: "moments" },
    { label: "Nachrichten", value: o.news, sub: "in Neues", color: "#1D5FBF", tab: "content" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {tiles.map((t) => (
          <button key={t.label} onClick={() => goTo(t.tab)} className="flex flex-col gap-1 rounded-3xl bg-white p-5 text-left transition hover:shadow-md">
            <span className="label-caps" style={{ color: t.color }}>
              {t.label}
            </span>
            <span className="font-display text-4xl font-extrabold">{fmt(t.value)}</span>
            <span className="text-sm text-[#555B66]">{t.sub}</span>
          </button>
        ))}
      </div>
      <Panel title="Aktivste Viertel">
        {o.districts.length ? (
          <div className="flex flex-col gap-2.5">
            {o.districts.map((d) => (
              <div key={d.name} className="flex items-center gap-3 text-sm">
                <span className="w-56 shrink-0 truncate font-semibold">{d.name}</span>
                <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#F7E3EB]">
                  <span className="block h-full rounded-full bg-[#B4235A]" style={{ width: `${(d.n / max) * 100}%` }} />
                </span>
                <span className="w-10 text-right font-semibold">{d.n}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-[#555B66]">Noch keine Momente.</p>
        )}
      </Panel>
    </div>
  );
}
