"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { AuthorAvatar } from "@/components/author";
import { DailyAffirmation, DailyFact } from "@/components/daily-cards";
import { DailyProgress, setTaskDone } from "@/components/daily-progress";
import { OnboardingTour } from "@/components/onboarding-tour";
import { useDistrict } from "@/components/district-provider";
import { IconCheck, IconChevronRight, IconSun, IconUp } from "@/components/icons";
import { NewsImage } from "@/components/news-image";
import { districtDistanceKm, districtShort } from "@/lib/districts";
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
      <DailyAffirmation />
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
            <span className="px-3 pt-2.5 pb-3">
              <span className="line-clamp-3 text-sm leading-snug font-bold">{n.title}</span>
            </span>
          </Link>
        ))}
        {!news && [0, 1, 2].map((i) => <div key={i} className="h-[158px] w-[156px] shrink-0 animate-pulse rounded-[20px] bg-white" />)}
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

  useEffect(() => {
    getSupabase()
      .from("moments")
      .select(MOMENT_COLS)
      .eq("status", "approved")
      .eq("day", todayMunich()) // nur von heute – ab 0:00 sucht München den neuen Moment des Tages
      .order("hearts", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        setM(data as Moment | null);
      });
  }, []);

  // Ohne Foto: kein leeres Bild, sondern ein Kommentar-Zettel wie auf der Pinnwand
  if (!m?.image_path) {
    return (
      <Link href="/moment" data-tour="moment-card" className="relative mt-2 flex flex-col gap-3 rounded-3xl bg-[#FBE3EC] px-[18px] pt-5 pb-[18px]">
        <span
          aria-hidden="true"
          className="absolute -top-2 left-1/2 size-4 -translate-x-1/2 rounded-full bg-[#B4235A]"
          style={{ boxShadow: "0 3px 4px rgba(21,22,26,0.3), inset -3px -3px 0 rgba(0,0,0,0.18)" }}
        />
        <span className="label-caps self-start rounded-full bg-white px-3 py-1.5 text-[#B4235A]">Moment des Tages</span>
        <span className="font-display text-[21px] leading-snug font-semibold text-[#15161A]">
          {m ? `„${m.text}“` : "Teil den ersten Moment des Tages!"}
        </span>
        {m && (
          <span className="flex items-center gap-2 text-[13px] text-[#6E1838]">
            <AuthorAvatar name={m.author_name} avatar={m.author_avatar} size={24} />
            <span>
              <strong className="text-[#15161A]">{m.author_name ?? "Anonym"}</strong> · {districtShort(m.district_id)}
            </span>
          </span>
        )}
      </Link>
    );
  }

  return (
    <Link href="/moment" data-tour="moment-card" className="relative block h-[250px] overflow-hidden rounded-3xl bg-[#6E1838] text-[#C9708F]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imageUrl(m.image_path)} alt="" className="absolute inset-0 size-full object-cover" />
      <span className="label-caps absolute top-3.5 left-3.5 rounded-full bg-white px-3 py-1.5 text-[#B4235A]">Moment des Tages</span>
      <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-gradient-to-t from-[rgba(40,6,20,0.85)] to-transparent px-[18px] pt-[60px] pb-[18px]">
        <span className="font-display line-clamp-2 text-[21px] leading-tight font-semibold text-white">„{m.text}“</span>
        <span className="flex items-center gap-2 text-[13px] text-[#F2D4DF]">
          {m.author_name && <AuthorAvatar name={m.author_name} avatar={m.author_avatar} size={24} />}
          {districtShort(m.district_id)} · {m.author_name ?? "anonym"}
        </span>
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

  const [celebrate, setCelebrate] = useState(0);

  const toggle = async () => {
    if (!challenge) return;
    const next = !done;
    setDone(next);
    if (next) setCelebrate((n) => n + 1); // Animation nur beim aktiven Erledigen
    setTaskDone("challenge", next); // Fortschrittsbalken (auch rückgängig)
    localStorage.setItem(`minga.challenge.${challenge.day}`, next ? "1" : "0");
    // Zahl sofort anpassen, Server-Wert kommt gleich hinterher
    setChallenge({ ...challenge, total: Math.max(0, challenge.total + (next ? 1 : -1)) });
    const { data } = await getSupabase().rpc("set_challenge_done", {
      p_day: challenge.day,
      p_client: clientId(),
      p_district: districtId,
      p_done: next,
    });
    if (typeof data === "number") setChallenge((c) => (c ? { ...c, total: data } : c));
    loadRanking(challenge.day);
  };

  useEffect(() => {
    if (!celebrate) return;
    const t = setTimeout(() => setCelebrate(0), 1400);
    return () => clearTimeout(t);
  }, [celebrate]);

  if (!challenge) return <div className="h-[200px] animate-pulse rounded-3xl bg-[#16A9DD]/30" />;

  const top = Math.max(1, ...ranking.map((r) => r.n));
  // Gleichstand = gleicher Platz (1, 1, 3 …)
  const placed = ranking
    .map((r) => ({ ...r, place: 1 + ranking.filter((o) => o.n > r.n).length }))
    .filter((r) => r.place <= 3);
  const leaders = placed.filter((r) => r.place === 1);
  const leaderNames = leaders.map((r) => districtShort(r.district_id));
  const leaderText =
    leaderNames.length > 1 ? `${leaderNames.slice(0, -1).join(", ")} und ${leaderNames.at(-1)}` : leaderNames[0];
  const total = challenge.total;

  return (
    <section className="flex flex-col gap-3.5 rounded-3xl bg-[#DDF3FC] py-[18px] pr-[18px] pl-5 text-[#15161A]">
      <div className="flex items-center gap-3.5">
        <div className="flex flex-1 flex-col gap-1.5">
          <span className="label-caps text-[#176C8D]">Tageschallenge</span>
          <span className="font-display text-xl leading-tight font-semibold">{challenge.text}</span>
        </div>
        <div className="relative shrink-0">
          {celebrate > 0 && (
            <span key={celebrate} aria-hidden="true" className="pointer-events-none absolute inset-0">
              <span className="minga-ring absolute inset-0 rounded-full border-4 border-[#C9F2DA]" />
              {CONFETTI.map((c, i) => (
                <span
                  key={i}
                  className="minga-confetti absolute top-1/2 left-1/2 size-2 rounded-[2px]"
                  style={{ background: c.color, "--dx": `${c.dx}px`, "--dy": `${c.dy}px`, "--rot": `${c.rot}deg` } as React.CSSProperties}
                />
              ))}
            </span>
          )}
          <button
            onClick={toggle}
            aria-label={done ? "Erledigt – rückgängig machen" : "Als erledigt markieren"}
            data-tour="challenge"
            aria-pressed={done}
            className="relative flex size-14 items-center justify-center rounded-full text-[#15161A] transition-colors"
            style={{ background: done ? "#C9F2DA" : "#FFC81E" }}
          >
            <span key={celebrate} className={`flex ${celebrate ? "minga-pop" : ""}`}>
              <IconCheck size={26} />
            </span>
          </button>
        </div>
      </div>

      <p className="flex items-baseline gap-2" aria-live="polite">
        <span key={total} className="minga-bump font-display text-[28px] leading-none font-extrabold">
          {fmt(total)}
        </span>
        <span className="text-sm font-semibold text-[#3F6474]">
          {total === 0
            ? "Noch niemand – sei heute die erste Person!"
            : total === 1
              ? "Teilnehmer hat die Challenge heute erledigt"
              : "Teilnehmer haben die Challenge heute erledigt"}
        </span>
      </p>

      {done && (
        <div className="minga-reveal flex flex-col gap-2.5 rounded-2xl bg-[#C8EAF6] px-3.5 py-3" aria-live="polite">
          {celebrate > 0 && <span className="text-sm font-bold text-[#C9F2DA]">Geschafft! Du bist dabei.</span>}
          {leaders.length > 0 ? (
            <>
              <span className="text-[13px] text-[#3F6474]">
                {leaders.length > 1 ? "Gleichauf vorne liegen" : "Vorne liegt"}{" "}
                <strong className="text-[#15161A]">{leaderText}</strong>
              </span>
              <ol className="flex flex-col gap-2">
                {placed.map((r, i) => (
                  <li key={r.district_id} className="flex items-center gap-2.5 text-[13px]">
                    <span
                      className="flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-extrabold"
                      style={{ background: PODIUM[r.place - 1].bg, color: PODIUM[r.place - 1].fg }}
                      aria-label={`Platz ${r.place}`}
                    >
                      {r.place}
                    </span>
                    <span className="w-[84px] shrink-0 truncate font-semibold">{districtShort(r.district_id)}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#176C8D]/20">
                      <span
                        className="minga-bar block h-full origin-left rounded-full"
                        style={{
                          width: `${(r.n / top) * 100}%`,
                          background: r.place === 1 ? "#FFC81E" : "rgba(23,108,141,0.7)",
                          animationDelay: `${150 + i * 120}ms`,
                        }}
                      />
                    </span>
                    <span className="w-8 shrink-0 text-right font-semibold">{fmt(r.n)}</span>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <span className="text-[13px] text-[#3F6474]">Noch kein Viertel im Ranking.</span>
          )}
          {!districtId && (
            <span className="text-[12px] text-[#3F6474]">Wähl dein Viertel, damit deine Teilnahme dort zählt.</span>
          )}
        </div>
      )}
    </section>
  );
}

const PODIUM = [
  { bg: "#FFC81E", fg: "#15161A" },
  { bg: "#E3E6EC", fg: "#15161A" },
  { bg: "#E8B48A", fg: "#4A2410" },
];

/** Konfetti-Teilchen rund um den Haken (feste Werte, damit SSR und Client gleich sind) */
const CONFETTI = Array.from({ length: 14 }, (_, i) => {
  const a = (i / 14) * Math.PI * 2;
  const r = 46 + (i % 3) * 14;
  return {
    dx: Math.round(Math.cos(a) * r),
    dy: Math.round(Math.sin(a) * r),
    rot: (i * 67) % 360,
    color: ["#FFC81E", "#C9F2DA", "#F7D9E4", "#FFFFFF"][i % 4],
  };
});

/* ---------------- Lächel-Index ---------------- */
function SmileIndex({ districtId }: { districtId: number | null }) {
  const [score, setScore] = useState<{ today: number; yesterday: number } | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!districtId) return;
    getSupabase()
      .rpc("smile_index", { p_district: districtId })
      .then(({ data }) => setScore((data as { today: number; yesterday: number }[] | null)?.[0] ?? null));
  }, [districtId]);

  if (!score || !districtId) return null;
  const C = 2 * Math.PI * 34;
  const delta = score.today - score.yesterday;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-4 rounded-3xl bg-white p-[18px] text-left active:scale-[0.99]"
        aria-label={`Lächel-Index ${score.today} Prozent – Erklärung öffnen`}
      >
        <svg width="84" height="84" viewBox="0 0 84 84" aria-hidden="true" className="shrink-0">
          <circle cx="42" cy="42" r="34" fill="none" stroke="#FFF1C2" strokeWidth="10" />
          <circle
            cx="42" cy="42" r="34" fill="none" stroke="#FFC81E" strokeWidth="10" strokeLinecap="round"
            strokeDasharray={`${(score.today / 100) * C} ${C}`} transform="rotate(-90 42 42)"
          />
          <text x="42" y="49" textAnchor="middle" className="font-display" fontWeight="800" fontSize="20" fill="#15161A">
            {score.today}%
          </text>
        </svg>
        <div className="flex flex-1 flex-col gap-1">
          <span className="label-caps text-[#A37800]">Lächel-Index</span>
          <span className="font-display text-[19px] leading-tight font-semibold">{districtShort(districtId)} lächelt heute</span>
          {delta !== 0 && (
            <span className={`inline-flex items-center gap-1 text-[13px] font-semibold ${delta > 0 ? "text-[#18794E]" : "text-[#8A5A00]"}`}>
              <span className={delta < 0 ? "rotate-180" : ""}><IconUp /></span>
              {delta > 0 ? "+" : ""}{delta} % seit gestern
            </span>
          )}
          <span className="text-xs font-semibold text-[#555B66]">Wie kommt das zustande? →</span>
        </div>
      </button>
      {open && <SmileSheet districtId={districtId} onClose={() => setOpen(false)} />}
    </>
  );
}

type SmileDay = { day: string; moments: number; challenges: number; hearts: number; score: number };

/** Große Ansicht: Lächel-Index in %, aufgeschlüsselt nach Grundstimmung, Momenten, Challenges und Herzen */
function SmileSheet({ districtId, onClose }: { districtId: number; onClose: () => void }) {
  const [days, setDays] = useState<SmileDay[] | null>(null);

  useEffect(() => {
    getSupabase()
      .rpc("smile_index_details", { p_district: districtId })
      .then(({ data }) => setDays((data as SmileDay[] | null) ?? []));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [districtId, onClose]);

  const today = days?.[0];
  const yesterday = days?.[1];
  const parts = today
    ? [
        { label: "Grundstimmung", detail: "jedes Viertel startet mit 50 %", value: 50, color: "#FFE48A" },
        { label: "Geteilte Momente", detail: `${today.moments} × 6 %`, value: today.moments * 6, color: "#B4235A" },
        { label: "Geschaffte Challenges", detail: `${today.challenges} × 2 %`, value: today.challenges * 2, color: "#18794E" },
        { label: "Herzen für Momente", detail: `${today.hearts} Herzen · je 10 = 1 %`, value: Math.floor(today.hearts / 10), color: "#1D5FBF" },
      ]
    : [];
  const raw = parts.reduce((sum, p) => sum + p.value, 0);
  const capped = raw > 100;
  const C = 2 * Math.PI * 70;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(14,15,18,0.6)]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="smile-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-[430px] flex-col gap-4 overflow-y-auto rounded-t-[28px] bg-white px-5 pt-5 pb-[max(28px,env(safe-area-inset-bottom))] motion-safe:animate-[minga-event-in_220ms_ease-out]"
      >
        <style>{`@keyframes minga-event-in{0%{transform:translateY(40px);opacity:0}100%{transform:none;opacity:1}}`}</style>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="label-caps text-[#A37800]">Lächel-Index</span>
            <h2 id="smile-title" className="font-display text-[24px] leading-tight font-extrabold">
              So lächelt {districtShort(districtId)} heute
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#F3F5F8] text-xl leading-none font-bold text-[#555B66]"
          >
            ×
          </button>
        </div>

        {!today ? (
          <div className="h-[340px] animate-pulse rounded-3xl bg-[#F3F5F8]" />
        ) : (
          <>
            <div className="flex flex-col items-center gap-1 py-1">
              <svg width="170" height="170" viewBox="0 0 170 170" role="img" aria-label={`${today.score} Prozent`}>
                <circle cx="85" cy="85" r="70" fill="none" stroke="#FFF1C2" strokeWidth="16" />
                <circle
                  cx="85" cy="85" r="70" fill="none" stroke="#FFC81E" strokeWidth="16" strokeLinecap="round"
                  strokeDasharray={`${(today.score / 100) * C} ${C}`} transform="rotate(-90 85 85)"
                />
                <text x="85" y="97" textAnchor="middle" className="font-display" fontWeight="800" fontSize="40" fill="#15161A">
                  {today.score}%
                </text>
              </svg>
              {yesterday && (
                <span className="text-sm font-semibold text-[#555B66]">
                  Gestern: {yesterday.score} %
                  {today.score !== yesterday.score && ` (${today.score > yesterday.score ? "+" : ""}${today.score - yesterday.score} %)`}
                </span>
              )}
            </div>

            {/* Zusammensetzung als gestapelter Balken */}
            <div className="flex h-4 w-full overflow-hidden rounded-full bg-[#F3F5F8]" aria-hidden="true">
              {parts.map((p) => (
                <span key={p.label} style={{ width: `${(Math.min(p.value, 100) / Math.max(100, raw)) * 100}%`, background: p.color }} />
              ))}
            </div>

            <div className="flex flex-col rounded-[18px] bg-[#F3F5F8] px-3.5">
              {parts.map((p, i) => (
                <div key={p.label} className={`flex items-center gap-3 py-3 ${i < parts.length - 1 ? "border-b border-[#E1E5EB]" : ""}`}>
                  <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ background: p.color }} />
                  <span className="flex flex-1 flex-col">
                    <span className="text-[15px] font-semibold">{p.label}</span>
                    <span className="text-[13px] text-[#555B66]">{p.detail}</span>
                  </span>
                  <span className="font-display text-lg font-extrabold">{i === 0 ? "" : "+"}{p.value} %</span>
                </div>
              ))}
            </div>
            <p className="text-center text-sm text-[#555B66]">
              {capped
                ? `Zusammen ${raw} % – mehr als 100 % geht nicht, ${districtShort(districtId)} strahlt heute voll! 🎉`
                : `50 + ${raw - 50} = ${today.score} %`}
            </p>

            <div className="flex flex-col gap-2 rounded-[18px] border border-[#FFE48A] bg-[#FFF8E1] p-3.5">
              <span className="text-[15px] font-bold">So bringst du dein Viertel zum Lächeln</span>
              <span className="text-sm leading-snug">📸 Teil einen schönen Moment (+6 %)</span>
              <span className="text-sm leading-snug">✅ Schaff die Tageschallenge (+2 %)</span>
              <span className="text-sm leading-snug">❤️ Verteil Herzen an Momente (10 Herzen = +1 %)</span>
              <span className="text-xs text-[#555B66]">Gezählt wird nur, was heute in {districtShort(districtId)} passiert. Um Mitternacht startet jedes Viertel wieder bei 50 %.</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------------- In deinem Viertel ---------------- */
function DistrictEvents({ districtId }: { districtId: number | null }) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [open, setOpen] = useState<{ ev: EventItem; color: (typeof EVENT_COLORS)[number] } | null>(null);

  useEffect(() => {
    // Alle Termine der nächsten 14 Tage – gerankt wird nach Nähe zum eigenen Viertel
    getSupabase()
      .from("events")
      .select("*")
      .gte("starts_at", new Date().toISOString())
      .lte("starts_at", new Date(Date.now() + 14 * 86400000).toISOString())
      .order("starts_at")
      .limit(150)
      .then(({ data }) => setEvents(pickBest((data as EventItem[]) ?? [], districtId)));
  }, [districtId]);

  if (!events.length) return null;

  return (
    <>
      <div className="flex items-baseline justify-between px-1 pt-1">
        <h2 className="font-display text-xl font-semibold">Termine</h2>
        {districtId && <span className="text-[13px] text-[#555B66]">nah an {districtShort(districtId)}</span>}
      </div>
      <div className="-mt-1.5 flex flex-col gap-2.5">
        {events.map((ev, i) => {
          const d = new Date(ev.starts_at);
          const c = EVENT_COLORS[i % EVENT_COLORS.length];
          return (
            <button
              key={ev.id}
              type="button"
              onClick={() => setOpen({ ev, color: c })}
              className="flex items-center gap-3.5 rounded-[18px] bg-white p-3 text-left active:scale-[0.99]"
            >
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
                  {eventTime(d)} Uhr{ev.location ? ` · ${ev.location}` : ""}
                </span>
                <span className="text-xs font-semibold" style={{ color: c.fg }}>
                  {ev.district_id ? (ev.district_id === districtId ? "In deinem Viertel" : districtShort(ev.district_id)) : "Ganz München"}
                </span>
              </div>
              <IconChevronRight color="#9AA0AA" />
            </button>
          );
        })}
      </div>
      {open && <EventSheet ev={open.ev} color={open.color} onClose={() => setOpen(null)} />}
    </>
  );
}

/**
 * Die 3 passendsten Termine: vor allem Nähe zum eigenen Viertel (gleiches Viertel > Nachbarviertel > weiter weg;
 * Termine für ganz München liegen dazwischen), dazu KI-Score (manuelle Termine = 8) und wie bald er ist.
 * Reihenfolge der Anzeige = Ranking.
 */
function pickBest(list: EventItem[], districtId: number | null) {
  const now = Date.now();
  const near = (e: EventItem) => {
    if (!districtId) return 0;
    if (e.district_id === districtId) return 6;
    const km = districtDistanceKm(districtId, e.district_id);
    return km === null ? 1.5 : Math.max(-3, 4 - km * 0.8); // ganz München ≈ ein paar km entfernt
  };
  const rank = (e: EventItem) => near(e) + (e.score ?? 8) * 0.6 - ((new Date(e.starts_at).getTime() - now) / 86400000) * 0.35;
  return [...list].sort((a, b) => rank(b) - rank(a)).slice(0, 3);
}

const eventTime = (d: Date) =>
  d.toLocaleTimeString("de-DE", { hour: "numeric", minute: "2-digit", timeZone: "Europe/Berlin" }).replace(":00", "");

/** Termin-Details: Datum, Uhrzeit, Ort, Beschreibung – mit Karte und Kalender */
function EventSheet({ ev, color, onClose }: { ev: EventItem; color: (typeof EVENT_COLORS)[number]; onClose: () => void }) {
  const d = new Date(ev.starts_at);
  const date = d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Berlin" });
  const place = ev.location ? `${ev.location}, München` : null;
  const isApple = typeof navigator !== "undefined" && /iPhone|iPad|Macintosh/i.test(navigator.userAgent);
  const mapUrl = place
    ? isApple
      ? `https://maps.apple.com/?q=${encodeURIComponent(place)}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`
    : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function addToCalendar() {
    const stamp = (t: Date) => t.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/[,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//minga.//DE",
      "BEGIN:VEVENT",
      `UID:${ev.id}@minga`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(d)}`,
      `DTEND:${stamp(new Date(d.getTime() + 2 * 60 * 60 * 1000))}`,
      `SUMMARY:${esc(ev.title)}`,
      ...(place ? [`LOCATION:${esc(place)}`] : []),
      ...(ev.description ? [`DESCRIPTION:${esc(ev.description)}`] : []),
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${ev.title.replace(/[^\p{L}\d]+/gu, "-").slice(0, 40) || "termin"}.ics`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(14,15,18,0.6)]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85dvh] w-full max-w-[430px] flex-col gap-4 overflow-y-auto rounded-t-[28px] bg-white px-5 pt-5 pb-[max(28px,env(safe-area-inset-bottom))] motion-safe:animate-[minga-event-in_220ms_ease-out]"
      >
        <style>{`@keyframes minga-event-in{0%{transform:translateY(40px);opacity:0}100%{transform:none;opacity:1}}`}</style>
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-16 w-[60px] shrink-0 flex-col items-center justify-center rounded-[16px]" style={{ background: color.bg, color: color.fg }}>
            <span className="text-xs font-bold uppercase">
              {d.toLocaleDateString("de-DE", { weekday: "short", timeZone: "Europe/Berlin" }).replace(".", "")}
            </span>
            <span className="font-display text-2xl leading-none font-extrabold">
              {d.toLocaleDateString("de-DE", { day: "numeric", timeZone: "Europe/Berlin" }).replace(".", "")}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="flex size-11 items-center justify-center rounded-full bg-[#F3F5F8] text-xl leading-none font-bold text-[#555B66]"
          >
            ×
          </button>
        </div>

        <h2 id="event-title" className="font-display text-[26px] leading-tight font-extrabold">
          {ev.title}
        </h2>

        <div className="flex flex-col gap-2 rounded-[18px] bg-[#F3F5F8] p-3.5 text-[15px]">
          <span>
            <span className="font-semibold">Wann:</span> {date}, {eventTime(d)} Uhr
          </span>
          {ev.location && (
            <span>
              <span className="font-semibold">Wo:</span> {ev.location}
            </span>
          )}
          <span>
            <span className="font-semibold">Viertel:</span> {ev.district_id ? districtShort(ev.district_id) : "ganz München"}
          </span>
        </div>

        <p className="text-base leading-normal">{ev.description || "Mehr Infos gibt's direkt vor Ort – schau einfach vorbei!"}</p>
        {ev.source === "muenchen.de" && <p className="-mt-2 text-xs text-[#555B66]">Quelle: muenchen.de · ausgewählt von der minga.-KI</p>}

        <div className="flex flex-col gap-2 pt-1">
          {mapUrl && (
            <a
              href={mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-13 items-center justify-center rounded-full bg-[#FFC81E] py-3.5 text-base font-bold text-[#15161A]"
            >
              Auf der Karte zeigen
            </a>
          )}
          {ev.url && (
            <a
              href={ev.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-13 items-center justify-center rounded-full border border-[#D5DAE1] py-3.5 text-base font-bold text-[#15161A]"
            >
              Mehr Infos & Tickets
            </a>
          )}
          <button
            type="button"
            onClick={addToCalendar}
            className="min-h-13 rounded-full border border-[#D5DAE1] py-3.5 text-base font-bold text-[#15161A]"
          >
            In meinen Kalender
          </button>
        </div>
      </div>
    </div>
  );
}
