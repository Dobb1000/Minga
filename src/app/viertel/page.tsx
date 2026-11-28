"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Sparkles, Trophy } from "lucide-react";
import { RequireAuth } from "@/components/require-auth";
import { useAuth } from "@/components/auth-provider";
import { Card, Spinner, inputClass } from "@/components/ui";
import { getSupabase } from "@/lib/supabase/client";
import type { EventItem, Fact, FeedPost } from "@/lib/types";
import { imageUrl, todayMunich } from "@/lib/utils";
import { useDistricts } from "@/lib/use-districts";

export default function ViertelPage() {
  return (
    <RequireAuth>
      <Viertel />
    </RequireAuth>
  );
}

function Viertel() {
  const { profile } = useAuth();
  const districts = useDistricts();
  const [districtId, setDistrictId] = useState<number | null>(profile?.district_id ?? null);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [facts, setFacts] = useState<Fact[]>([]);
  const [weekTop, setWeekTop] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.district_id && districtId === null) setDistrictId(profile.district_id);
  }, [profile, districtId]);

  useEffect(() => {
    const supabase = getSupabase();
    const districtFilter = districtId ? `district_id.eq.${districtId},district_id.is.null` : "district_id.is.null";
    setLoading(true);

    Promise.all([
      supabase
        .from("events")
        .select("*")
        .or(districtFilter)
        .gte("starts_at", new Date().toISOString())
        .order("starts_at")
        .limit(10),
      supabase.from("facts").select("*").or(districtFilter).limit(10),
      // Wochenrückblick: beliebteste Momente der letzten 7 Tage im Viertel
      districtId
        ? supabase
            .from("feed_posts")
            .select("*")
            .eq("status", "approved")
            .eq("district_id", districtId)
            .gte("post_date", todayMunich(-7))
            .limit(100)
        : Promise.resolve({ data: [] }),
    ]).then(([ev, fa, wk]) => {
      setEvents((ev.data as EventItem[]) ?? []);
      setFacts((fa.data as Fact[]) ?? []);
      const top = ((wk.data as FeedPost[]) ?? []).sort((a, b) => b.like_count - a.like_count).slice(0, 6);
      setWeekTop(top);
      setLoading(false);
    });
  }, [districtId]);

  return (
    <div className="space-y-5 pt-2">
      <div>
        <h1 className="font-display text-2xl font-semibold">Im Viertel</h1>
        <select
          className={`${inputClass} mt-3`}
          value={districtId ?? ""}
          onChange={(e) => setDistrictId(e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">Viertel wählen …</option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : (
        <>
          <section className="space-y-2">
            <h2 className="flex items-center gap-2 font-semibold">
              <Trophy className="size-5 text-amber-500" /> Highlights der Woche
            </h2>
            {weekTop.length ? (
              <div className="grid grid-cols-3 gap-1.5">
                {weekTop.map((p) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={p.id}
                    src={imageUrl(p.image_path)}
                    alt={p.caption ?? ""}
                    className="aspect-square w-full rounded-xl object-cover"
                  />
                ))}
              </div>
            ) : (
              <p className="text-sm text-stone-500">Diese Woche noch keine Momente hier.</p>
            )}
          </section>

          <section className="space-y-2">
            <h2 className="flex items-center gap-2 font-semibold">
              <CalendarDays className="size-5 text-sky-600" /> Events & Kultur
            </h2>
            {events.map((ev) => (
              <Card key={ev.id} className="space-y-1">
                <p className="text-xs font-semibold text-sky-700 uppercase">
                  {new Date(ev.starts_at).toLocaleString("de-DE", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                <p className="font-semibold">{ev.title}</p>
                {ev.location && <p className="text-sm text-stone-500">{ev.location}</p>}
                {ev.description && <p className="text-sm">{ev.description}</p>}
              </Card>
            ))}
            {events.length === 0 && <p className="text-sm text-stone-500">Gerade keine Events eingetragen.</p>}
          </section>

          <section className="space-y-2">
            <h2 className="flex items-center gap-2 font-semibold">
              <Sparkles className="size-5 text-amber-600" /> Wusstest du schon?
            </h2>
            {facts.map((f) => (
              <Card key={f.id} className="bg-amber-50 text-sm ring-amber-100">
                {f.text}
                {f.source && <p className="mt-1 text-xs text-amber-700/70">Quelle: {f.source}</p>}
              </Card>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
