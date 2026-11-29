"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Avatar } from "@/components/avatar";
import { IconCamera, IconCheck, IconGear, IconHeart, IconImage, IconPin, IconStar, IconSun } from "@/components/icons";
import { BackButton } from "@/components/screen-header";
import { districtShort } from "@/lib/districts";
import { getSupabase } from "@/lib/supabase/client";
import type { Moment, Stats } from "@/lib/types";
import { imageUrl, uploadAvatar } from "@/lib/utils";

const TILE_COLORS = [
  { bg: "#6E1838", fg: "#C9708F" },
  { bg: "#17396E", fg: "#6F93CF" },
  { bg: "#12513A", fg: "#5FA585" },
];

/** „Heute“, „Gestern“ oder z. B. „Fr., 27. Nov.“ (kurz: „27.11.“) */
function fmtDay(day: string, short = false) {
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
  const yesterday = new Date(Date.now() - 86400000).toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" });
  if (day === today) return "Heute";
  if (day === yesterday) return "Gestern";
  const d = new Date(`${day}T12:00:00`);
  return short
    ? d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })
    : d.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

/** Ein alter Moment groß – wie eine Seite im Tagebuch */
function MomentDetail({ moment: m, color, onClose }: { moment: Moment; color: (typeof TILE_COLORS)[number]; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const time = new Date(m.created_at).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(14,15,18,0.6)]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mein Moment"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-[430px] flex-col gap-4 overflow-y-auto rounded-t-[28px] bg-white px-5 pt-5 pb-[max(28px,env(safe-area-inset-bottom))]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="label-caps text-[#B4235A]">Mein Moment</span>
            <span className="font-display text-xl leading-tight font-extrabold">{fmtDay(m.day)}</span>
            <span className="text-[13px] text-[#555B66]">um {time} Uhr</span>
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
        {m.image_path ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl(m.image_path)} alt="" className="max-h-[50dvh] w-full rounded-[20px] object-cover" />
        ) : (
          <div className="rounded-[20px] p-5" style={{ background: color.bg }}>
            <span className="font-display text-[22px] leading-snug font-semibold text-white">„{m.text}“</span>
          </div>
        )}
        {m.image_path && <p className="font-display text-lg leading-snug font-semibold">„{m.text}“</p>}
        <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-[#FBE3EC] px-3 py-1.5 text-sm font-bold text-[#B4235A]">
          <IconHeart size={16} /> {m.hearts} {m.hearts === 1 ? "Herz" : "Herzen"}
        </span>
      </div>
    </div>
  );
}

export default function ProfilPage() {
  const router = useRouter();
  const { session, profile, loading, updateProfile, signOut } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [moments, setMoments] = useState<Moment[]>([]);
  const [openMoment, setOpenMoment] = useState<{ m: Moment; color: (typeof TILE_COLORS)[number] } | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!loading && !session) router.replace("/login");
  }, [loading, session, router]);

  useEffect(() => {
    if (!session) return;
    const supabase = getSupabase();
    supabase.rpc("my_stats").then(({ data }) => setStats((data as Stats[] | null)?.[0] ?? null));
    supabase.rpc("my_moments").then(({ data }) => setMoments((data as Moment[]) ?? []));
  }, [session]);

  async function changeAvatar(file: File | undefined) {
    if (!file || !session) return;
    setUploading(true);
    try {
      const path = await uploadAvatar(session.user.id, file);
      await updateProfile({ avatar_path: path });
    } finally {
      setUploading(false);
    }
  }

  async function logout() {
    await signOut();
    router.push("/login");
  }

  if (!session || !profile) {
    return (
      <div className="flex flex-col gap-3.5 px-4 pt-[18px]">
        <BackButton href="/" />
        <div className="h-[300px] animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  const s = stats ?? { moments: 0, challenges: 0, streak: 0, joined: null };
  const since = new Date(s.joined ?? profile.created_at)
    .toLocaleDateString("de-DE", { month: "short", year: "numeric" })
    .replace(/^(\w{3})\w*\.?/, "$1.");
  const hearts = moments.reduce((a, m) => a + m.hearts, 0);
  const early = moments.some(
    (m) => Number(new Date(m.created_at).toLocaleString("de-DE", { hour: "numeric", hour12: false, timeZone: "Europe/Berlin" })) < 9,
  );

  // Abzeichen aus echten Daten; noch nicht erreichte sind ausgegraut
  const badges = [
    { label: "Viertel-Held", earned: s.challenges >= 1 && !!profile.district_id, color: "#5B3FD1", tint: "#EFEBFF", icon: <IconPin size={24} /> },
    { label: "Früh-aufsteher", earned: early, color: "#A37800", tint: "#FFF1C2", icon: <IconSun size={24} color="currentColor" /> },
    { label: "Herz-Sammler", earned: hearts >= 10, color: "#B4235A", tint: "#F7D9E4", icon: <IconHeart size={24} /> },
    { label: "Erster Moment", earned: s.moments >= 1, color: "#18794E", tint: "#DFF2E8", icon: <IconCheck size={24} /> },
    { label: "3 Tage Streak", earned: s.streak >= 3, color: "#1D5FBF", tint: "#E3ECFA", icon: <IconStar size={24} color="currentColor" /> },
  ];

  return (
    <div className="flex flex-col gap-3.5 px-4 pt-[18px] pb-8">
      <div className="flex items-center justify-between">
        <BackButton href="/" />
        <span className="font-display text-lg font-semibold">Profil</span>
        <Link href="/einstellungen" aria-label="Einstellungen" className="flex size-11 items-center justify-center rounded-full bg-white">
          <IconGear />
        </Link>
      </div>

      <section className="flex flex-col items-center gap-2.5 rounded-3xl bg-white px-[18px] py-[22px]">
        <div className="relative">
          <Avatar name={profile.name} path={profile.avatar_path} size={96} border={4} />
          <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={(e) => changeAvatar(e.target.files?.[0])} />
          <button
            onClick={() => fileInput.current?.click()}
            disabled={uploading}
            aria-label="Profilbild ändern"
            className="absolute -right-0.5 -bottom-0.5 flex size-9 items-center justify-center rounded-full border-[3px] border-white bg-[#15161A] text-white disabled:opacity-60"
          >
            <IconCamera size={16} />
          </button>
        </div>
        <div className="font-display text-2xl font-extrabold">{profile.name || "Ohne Namen"}</div>
        <div className="flex items-center gap-1.5 text-sm text-[#555B66]">
          <IconPin size={14} />
          {districtShort(profile.district_id)} · dabei seit {since}
        </div>
        <div className="mt-2 grid w-full grid-cols-3 gap-2">
          <Stat value={s.moments} label="Momente" />
          <Stat value={s.challenges} label="Challenges" />
          <Stat value={s.streak} label="Tage Streak" highlight />
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-3xl bg-white px-[18px] py-4">
        <span className="label-caps text-[#5B3FD1]">Abzeichen</span>
        <div className="no-scrollbar flex gap-2.5 overflow-x-auto">
          {badges.map((b) => (
            <div key={b.label} className="flex w-[72px] shrink-0 flex-col items-center gap-1.5">
              <span
                role="img"
                aria-label={b.earned ? `${b.label}: erreicht` : `${b.label}: noch nicht erreicht`}
                className={`flex size-[52px] items-center justify-center rounded-full ${b.earned ? "" : "bg-[#EEF0F3] text-[#9AA0AA]"}`}
                style={b.earned ? { background: b.tint, color: b.color } : undefined}
              >
                {b.icon}
              </span>
              <span className={`text-center text-[11px] font-semibold ${b.earned ? "" : "text-[#9AA0AA]"}`}>{b.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-3xl bg-white px-[18px] py-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="label-caps text-[#B4235A]">Meine Momente{moments.length ? ` · ${moments.length}` : ""}</span>
          {moments.length > 0 && <span className="text-xs text-[#555B66]">Dein Tagebuch</span>}
        </div>
        {moments.length ? (
          <div className="grid grid-cols-3 gap-2">
            {moments.map((m, i) => {
              const c = TILE_COLORS[i % TILE_COLORS.length];
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setOpenMoment({ m, color: c })}
                  aria-label={`Moment vom ${fmtDay(m.day)} öffnen`}
                  className="relative aspect-square w-full overflow-hidden rounded-[14px] text-left active:scale-[0.97]"
                  style={{ background: c.bg }}
                >
                  {m.image_path ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imageUrl(m.image_path)} alt="" className="absolute inset-0 size-full object-cover" />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center p-2 pb-6 text-center text-[11px] leading-tight font-semibold text-white">
                      <span className="line-clamp-4">{m.text}</span>
                    </span>
                  )}
                  <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-bold text-white">
                    {fmtDay(m.day, true)}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <Link href="/moment" className="flex items-center gap-3 text-sm text-[#555B66]">
            <span className="flex size-16 items-center justify-center rounded-[14px] bg-[#6E1838] text-[#C9708F]">
              <IconImage size={26} />
            </span>
            <span>
              Noch keine Momente – <span className="font-semibold text-[#B4235A]">teil deinen ersten!</span>
            </span>
          </Link>
        )}
      </section>

      {openMoment && <MomentDetail moment={openMoment.m} color={openMoment.color} onClose={() => setOpenMoment(null)} />}

      {profile.is_admin && (
        <Link href="/admin" className="flex min-h-[52px] items-center justify-center rounded-2xl bg-[#15161A] text-base font-semibold text-white">
          Admin-Dashboard
        </Link>
      )}

      <button onClick={logout} className="min-h-[52px] rounded-2xl border border-[#D5DAE1] bg-white text-base font-semibold">
        Abmelden
      </button>
    </div>
  );
}

function Stat({ value, label, highlight }: { value: number; label: string; highlight?: boolean }) {
  return (
    <div className={`rounded-2xl px-1.5 py-3 text-center ${highlight ? "bg-[#FFF6D6]" : "bg-[#F3F5F8]"}`}>
      <div className="font-display text-[22px] font-extrabold">{value}</div>
      <div className={`text-xs ${highlight ? "text-[#7A5A00]" : "text-[#555B66]"}`}>
        {label}
      </div>
    </div>
  );
}
