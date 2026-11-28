"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { AuthorAvatar } from "@/components/author";
import { DailyFact } from "@/components/daily-cards";
import { DailyProgress, setTaskDone } from "@/components/daily-progress";
import { OnboardingTour } from "@/components/onboarding-tour";
import { useDistrict } from "@/components/district-provider";
import { IconCheck, IconChevronRight, IconHeart, IconImage, IconSun, IconUp } from "@/components/icons";
import { NewsImage } from "@/components/news-image";
import { SunArcSmall } from "@/components/sun-arc";
import { districtShort } from "@/lib/districts";
import { getSupabase } from "@/lib/supabase/client";
import { MOMENT_COLS, type EventItem, type Moment } from "@/lib/types";
import { useNews } from "@/lib/use-news";
import { useWunder } from "@/lib/use-wunder";
import { clientId, fmt, imageUrl, todayMunich } from "@/lib/utils";

const EVENT_COLORS = [
  { bg: "#F7D9E4", fg: "#8A1C47" },
  { bg: "#DFF2E8", fg: "#12513A" },
  { bg: "#E3ECFA", fg: "#17396E" },
];

export default function StartPage() {
  const { districtId } = useDistrict();
  const news = useNews();
  const wunder = useWunder();
  const [dateLabel, setDateLabel] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDateLabel(
      new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Berlin" }),
    );
  }, []);

  // Radverkehr-Kachel: erste Zählstelle, letzter Tag im Verhältnis zum Wochenrekord
  const radVals = wunder ? Object.values(wunder.rad.stations)[0] ?? [] : [];
  const radMax = Math.max(1, ...radVals);
  const radLast = radVals.at(-1) ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between px-1 pt-1">
        <div>
          <div className="min-h-5 text-sm font-medium text-[#555B66]">{dateLabel}</div>
          <h1 className="font-display mt-0.5 text-[30px] leading-tight font-extrabold">Servus!</h1>
        </div>
        {wunder?.weather.temp != null && (
          <div className="flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-sm font-semibold">
            <IconSun /> {wunder.weather.temp}°
          </div>
        )}
      </div>

      <OnboardingTour />

      <div data-tour="progress">
        <DailyProgress />
      </div>

      <MomentOfTheDay />
      <Challenge districtId={districtId} />
      <DailyFact />

      <div className="flex items-baseline justify-between px-1 pt-1">
        <h2 className="font-display text-xl font-semibold">Heute in München</h2>
        <Link href="/neues" className="flex min-h-11 items-center text-sm font-semibold text-[#1D5FBF]">
          Alle
        </Link>
      </div>
      <div className="no-scrollbar -mx-4 -mt-2 flex gap-3 overflow-x-auto px-4 pb-1">
        {(news ?? []).slice(0, 3).map((n, i) => (
          <Link
            key={n.id}
            href={`/neues?a=${i}`}
            className="flex w-[156px] shrink-0 flex-col overflow-hidden rounded-[20px] bg-white"
          >
            <span className="relative h-[104px]">
              <NewsImage news={n} className="absolute inset-0" />
              <span className="absolute top-2 left-2 rounded-full bg-[#15161A] px-2.5 py-0.5 text-[11px] font-bold text-white">
                {n.category}
              </span>
            </span>
            <span className="line-clamp-2 h-[54px] px-3 pt-2.5 text-sm leading-snug font-bold">{n.title}</span>
          </Link>
        ))}
        {!news && [0, 1, 2].map((i) => <div key={i} className="h-[158px] w-[156px] shrink-0 animate-pulse rounded-[20px] bg-white" />)}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Link href="/wunder" className="flex flex-col gap-2 rounded-[20px] bg-white p-4">
          <span className="label-caps text-[#B45309]">Sonnenuntergang</span>
          <SunArcSmall progress={wunder?.sun.progress ?? 0.8} />
          <span className="font-display text-2xl font-extrabold">{wunder?.sun.sunset ?? "–"}</span>
        </Link>
        <Link href="/wunder" className="flex flex-col gap-2 rounded-[20px] bg-white p-4">
          <span className="label-caps text-[#1D5FBF]">Radverkehr</span>
          <span
            className="flex h-[54px] items-end gap-1.5"
            role="img"
            aria-label={`Radverkehr der letzten Tage, zuletzt ${Math.round((radLast / radMax) * 100)} Prozent vom Wochenrekord`}
          >
            {radVals.slice(-5).map((v, i, arr) => (
              <span
                key={i}
                className="flex-1 rounded-md"
                style={{ height: `${(v / radMax) * 100}%`, background: i === arr.length - 1 ? "#1D5FBF" : "#DCE6F7" }}
              />
            ))}
          </span>
          <span className="font-display text-2xl font-extrabold">
            {radVals.length ? `${Math.round((radLast / radMax) * 100)} %` : "–"}
          </span>
        </Link>
      </div>

      <SmileIndex districtId={districtId} />
      <DistrictEvents districtId={districtId} />

      <div className="flex flex-col items-center gap-1 py-6 text-center">
        <span className="font-display text-2xl font-extrabold">
          Bis morgen<span className="text-[#E0A800]">!</span>
        </span>
        <span className="text-sm text-[#555B66]">Mehr gibt&apos;s heute nicht – geh raus und genieß München.</span>
      </div>
    </div>
  );
}

/* ---------------- Moment des Tages ---------------- */
function MomentOfTheDay() {
  const [m, setM] = useState<Moment | null>(null);
  const [hearted, setHearted] = useState(false);

  useEffect(() => {
    getSupabase()
      .from("moments")
      .select(MOMENT_COLS)
      .eq("status", "approved")
      .order("day", { ascending: false })
      .order("hearts", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        const moment = data as Moment | null;
        setM(moment);
        if (moment) setHearted(localStorage.getItem(`minga.heart.${moment.id}`) === "1");
      });
  }, []);

  const heart = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!m || hearted) return;
    setHearted(true);
    setM({ ...m, hearts: m.hearts + 1 });
    localStorage.setItem(`minga.heart.${m.id}`, "1");
    await getSupabase().rpc("heart_moment", { p_id: m.id });
  };

  return (
    <Link href="/moment" data-tour="moment-card" className="relative block h-[250px] overflow-hidden rounded-3xl bg-[#6E1838] text-[#C9708F]">
      {m?.image_path ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl(m.image_path)} alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center">
          <IconImage size={64} strokeWidth={1.2} />
        </span>
      )}
      <span className="label-caps absolute top-3.5 left-3.5 flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[#B4235A]">
        <IconHeart /> Moment des Tages
      </span>
      {m && (
        <button
          onClick={heart}
          aria-label={hearted ? "Herz gegeben" : "Herz geben"}
          data-tour="moment"
          className="absolute top-3.5 right-3.5 flex min-h-8 items-center gap-1 rounded-full bg-[rgba(14,15,18,0.55)] px-2.5 py-1.5 text-xs font-semibold text-white"
        >
          <IconHeart size={13} strokeWidth={2.4} className={hearted ? "fill-[#FF8FB3] text-[#FF8FB3]" : ""} />
          {fmt(m.hearts)}
        </button>
      )}
      <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-gradient-to-t from-[rgba(40,6,20,0.85)] to-transparent px-[18px] pt-[60px] pb-[18px]">
        <span className="font-display line-clamp-2 text-[21px] leading-tight font-semibold text-white">
          {m ? m.text : "Teil den ersten Moment des Tages!"}
        </span>
        {m && (
          <span className="flex items-center gap-2 text-[13px] text-[#F2D4DF]">
            {m.author_name && <AuthorAvatar name={m.author_name} avatar={m.author_avatar} size={24} />}
            {districtShort(m.district_id)} · {m.author_name ?? "anonym"}
          </span>
        )}
      </span>
    </Link>
  );
}

/* ---------------- Tageschallenge ---------------- */
type Rank = { district_id: number; name: string; n: number };

function Challenge({ districtId }: { districtId: number | null }) {
  const { session } = useAuth();
  const [challenge, setChallenge] = useState<{ day: string; text: string; total: number } | null>(null);
  const [ranking, setRanking] = useState<Rank[]>([]);
  const [done, setDone] = useState(false);

  const loadRanking = useCallback(async (day: string) => {
    const { data } = await getSupabase().rpc("challenge_ranking", { p_day: day });
    setRanking((data as Rank[]) ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    getSupabase()
      .rpc("today_challenge")
      .then(({ data }) => {
        if (cancelled) return;
        const c = (data as { day: string; text: string; total: number }[] | null)?.[0];
        if (!c) return;
        setChallenge(c);
        const localDone = localStorage.getItem(`minga.challenge.${c.day}`) === "1";
        setDone(localDone);
        setTaskDone("challenge", localDone); // Fortschrittsbalken = Challenge-Status
        loadRanking(c.day);
        // Eingeloggt: Status vom Konto (auch von anderen Geräten)
        if (session) {
          getSupabase()
            .rpc("my_challenge_done", { p_day: c.day })
            .then(({ data }) => {
              if (cancelled || data !== true) return;
              setDone(true);
              setTaskDone("challenge", true);
            });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [loadRanking, session]);

  const toggle = async () => {
    if (!challenge) return;
    const next = !done;
    setDone(next);
    setTaskDone("challenge", next); // Fortschrittsbalken (auch rückgängig)
    localStorage.setItem(`minga.challenge.${challenge.day}`, next ? "1" : "0");
    const { data } = await getSupabase().rpc("set_challenge_done", {
      p_day: challenge.day,
      p_client: clientId(),
      p_district: districtId,
      p_done: next,
    });
    if (typeof data === "number") setChallenge({ ...challenge, total: data });
    loadRanking(challenge.day);
  };

  if (!challenge) return <div className="h-[200px] animate-pulse rounded-3xl bg-[#5B3FD1]/30" />;

  const top = Math.max(1, ...ranking.map((r) => r.n));

  return (
    <section className="flex flex-col gap-3.5 rounded-3xl bg-[#5B3FD1] py-[18px] pr-[18px] pl-5 text-white">
      <div className="flex items-center gap-3.5">
        <div className="flex flex-1 flex-col gap-1.5">
          <span className="label-caps text-[#E9E4FF]">Tageschallenge</span>
          <span className="font-display text-xl leading-tight font-semibold">{challenge.text}</span>
        </div>
        <button
          onClick={toggle}
          aria-label={done ? "Erledigt – rückgängig machen" : "Als erledigt markieren"}
          data-tour="challenge"
          aria-pressed={done}
          className="flex size-14 shrink-0 items-center justify-center rounded-full text-[#15161A] transition"
          style={{ background: done ? "#C9F2DA" : "#FFC81E" }}
        >
          <IconCheck size={26} />
        </button>
      </div>
      <div className="flex items-center gap-2.5">
        <div className="flex" aria-hidden="true">
          {[
            ["LM", "#FFC81E", "#15161A"],
            ["JS", "#F7D9E4", "#8A1C47"],
            ["AK", "#DFF2E8", "#12513A"],
          ].map(([t, bg, fg], i) => (
            <span
              key={t}
              className="flex size-7 items-center justify-center rounded-full border-2 border-[#5B3FD1] text-[11px] font-bold"
              style={{ background: bg, color: fg, marginLeft: i ? -8 : 0 }}
            >
              {t}
            </span>
          ))}
        </div>
        <span className="text-sm font-semibold">{fmt(challenge.total)} dabei</span>
      </div>
      {ranking.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl bg-white/10 px-3.5 py-3">
          {ranking.map((r, i) => (
            <div key={r.district_id} className="flex items-center gap-2.5 text-[13px]">
              <span className="w-[92px] shrink-0 truncate font-semibold">{districtShort(r.district_id)}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-white/20">
                <span
                  className="block h-full rounded-full"
                  style={{ width: `${(r.n / top) * 100}%`, background: i === 0 ? "#FFC81E" : "rgba(255,255,255,0.7)" }}
                />
              </span>
              <span className="w-8 shrink-0 text-right font-semibold">{r.n}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* ---------------- Lächel-Index ---------------- */
function SmileIndex({ districtId }: { districtId: number | null }) {
  const [score, setScore] = useState<{ today: number; yesterday: number } | null>(null);

  useEffect(() => {
    if (!districtId) return;
    getSupabase()
      .rpc("smile_index", { p_district: districtId })
      .then(({ data }) => setScore((data as { today: number; yesterday: number }[] | null)?.[0] ?? null));
  }, [districtId]);

  if (!score) return null;
  const C = 2 * Math.PI * 34;
  const delta = score.today - score.yesterday;

  return (
    <section className="flex items-center gap-4 rounded-3xl bg-white p-[18px]">
      <svg width="84" height="84" viewBox="0 0 84 84" role="img" aria-label={`Lächel-Index ${score.today} von 100`} className="shrink-0">
        <circle cx="42" cy="42" r="34" fill="none" stroke="#FFF1C2" strokeWidth="10" />
        <circle
          cx="42" cy="42" r="34" fill="none" stroke="#FFC81E" strokeWidth="10" strokeLinecap="round"
          strokeDasharray={`${(score.today / 100) * C} ${C}`} transform="rotate(-90 42 42)"
        />
        <text x="42" y="49" textAnchor="middle" className="font-display" fontWeight="800" fontSize="22" fill="#15161A">
          {score.today}
        </text>
      </svg>
      <div className="flex flex-col gap-1">
        <span className="label-caps text-[#A37800]">Lächel-Index</span>
        <span className="font-display text-[19px] leading-tight font-semibold">{districtShort(districtId)} lächelt heute</span>
        {delta !== 0 && (
          <span className={`inline-flex items-center gap-1 text-[13px] font-semibold ${delta > 0 ? "text-[#18794E]" : "text-[#8A5A00]"}`}>
            <span className={delta < 0 ? "rotate-180" : ""}><IconUp /></span>
            {delta > 0 ? "+" : ""}{delta} seit gestern
          </span>
        )}
      </div>
    </section>
  );
}

/* ---------------- In deinem Viertel ---------------- */
function DistrictEvents({ districtId }: { districtId: number | null }) {
  const [events, setEvents] = useState<EventItem[]>([]);

  useEffect(() => {
    const filter = districtId ? `district_id.eq.${districtId},district_id.is.null` : "district_id.is.null";
    getSupabase()
      .from("events")
      .select("*")
      .or(filter)
      .gte("starts_at", `${todayMunich()}T00:00:00`)
      .order("starts_at")
      .limit(3)
      .then(({ data }) => setEvents((data as EventItem[]) ?? []));
  }, [districtId]);

  if (!events.length) return null;

  return (
    <>
      <h2 className="font-display px-1 pt-1 text-xl font-semibold">In deinem Viertel</h2>
      <div className="-mt-1.5 flex flex-col gap-2.5">
        {events.map((ev, i) => {
          const d = new Date(ev.starts_at);
          const c = EVENT_COLORS[i % EVENT_COLORS.length];
          const time = d.toLocaleTimeString("de-DE", { hour: "numeric", minute: "2-digit", timeZone: "Europe/Berlin" });
          return (
            <div key={ev.id} className="flex items-center gap-3.5 rounded-[18px] bg-white p-3">
              <div className="flex h-14 w-[52px] shrink-0 flex-col items-center justify-center rounded-[14px]" style={{ background: c.bg, color: c.fg }}>
                <span className="text-[11px] font-bold uppercase">
                  {d.toLocaleDateString("de-DE", { weekday: "short", timeZone: "Europe/Berlin" }).replace(".", "")}
                </span>
                <span className="font-display text-xl leading-none font-extrabold">
                  {d.toLocaleDateString("de-DE", { day: "numeric", timeZone: "Europe/Berlin" }).replace(".", "")}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-bold">{ev.title}</span>
                <span className="text-[13px] text-[#555B66]">
                  {time.replace(":00", "")} Uhr{ev.location ? ` · ${ev.location}` : ""}
                </span>
              </div>
              <IconChevronRight color="#9AA0AA" />
            </div>
          );
        })}
      </div>
    </>
  );
}