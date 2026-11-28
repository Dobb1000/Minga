"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { markDone } from "@/components/daily-progress";
import { useDistrict } from "@/components/district-provider";
import { AuthorAvatar } from "@/components/author";
import { IconCamera, IconCheck, IconShield } from "@/components/icons";
import { districtShort } from "@/lib/districts";
import { getSupabase } from "@/lib/supabase/client";
import { MOMENT_COLS, type Moment } from "@/lib/types";
import { compressImage, imageUrl, timeAgo, todayMunich } from "@/lib/utils";

type Phase = "idle" | "sending" | "checking" | "rejected" | "done";
/** Ohne Konto: Tageslimit pro Gerät */
const POSTED_KEY = "minga.moment.day";

export default function MomentPage() {
  const { districtId } = useDistrict();
  const { session, profile } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);
  const [moments, setMoments] = useState<Moment[]>([]);
  const [draft, setDraft] = useState("");
  const [anon, setAnon] = useState(true);
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [reason, setReason] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [postedToday, setPostedToday] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(localStorage.getItem("minga.name") ?? "");
    getSupabase()
      .from("moments")
      .select(MOMENT_COLS)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(30)
      .then(({ data }) => setMoments((data as Moment[]) ?? []));
  }, []);

  // 1 Moment pro Tag – mit Konto am Konto geprüft (abgelehnte zählen nicht), ohne Konto pro Gerät
  useEffect(() => {
    if (!session) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPostedToday(localStorage.getItem(POSTED_KEY) === todayMunich());
      return;
    }
    getSupabase()
      .rpc("my_moment_today")
      .then(({ data }) => setPostedToday(data === true));
  }, [session]);

  // Eingeloggt: Standard „anonym“ und Name kommen aus dem Profil/den Einstellungen
  useEffect(() => {
    if (!profile) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnon(profile.share_anon);
    if (profile.name) setName(profile.name);
  }, [profile]);

  function pick(f: File | undefined) {
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  function removePhoto() {
    setFile(null);
    setPreview(null);
    if (fileInput.current) fileInput.current.value = "";
  }

  async function submit() {
    const text = draft.trim();
    if (text.length < 3) return;
    setError(null);
    setReason(null);
    setPhase("sending");
    const supabase = getSupabase();
    const id = crypto.randomUUID();
    const author = anon ? null : name.trim() || null;

    try {
      let image_path: string | null = null;
      if (file) {
        const blob = await compressImage(file);
        image_path = `moments/${id}.jpg`;
        const { error: upErr } = await supabase.storage.from("posts").upload(image_path, blob, { contentType: "image/jpeg" });
        if (upErr) throw upErr;
      }

      const { error: insErr } = await supabase
        .from("moments")
        .insert({ id, district_id: districtId, text, author_name: author, image_path });
      if (insErr) throw insErr;

      // Ist der KI-Filter an, bleibt der Moment erst mal „pending“
      setPhase("checking");
      const { data: st } = await supabase.rpc("get_moment_status", { p_id: id });
      let status = (st as { status: string; moderation_reason: string | null }[] | null)?.[0];
      if (status?.status === "pending") {
        const { data, error: fnErr } = await supabase.functions.invoke("moderate-post", { body: { moment_id: id } });
        if (fnErr || !data?.status) {
          console.error("[moderate-post]", fnErr ?? data);
          throw new Error("Die KI-Prüfung ist gerade nicht erreichbar. Dein Moment wartet noch auf Freigabe – versuch's gleich nochmal.");
        }
        // Debug: hat wirklich die KI geprüft? (F12 → Konsole)
        if (data.checked_by === "ai" || data.checked_by === "filter") console.info(`[moderate-post] geprüft (${data.checked_by}):`, data.status);
        else console.warn("[moderate-post] KI NICHT erreicht – Fallback:", data.error);
        status = { status: data.status, moderation_reason: data.reason ?? null };
      }
      if (status?.status !== "approved" && status?.status !== "rejected") {
        throw new Error("Dein Moment wartet noch auf die KI-Prüfung.");
      }

      if (status?.status === "rejected") {
        setReason(status.moderation_reason);
        setPhase("rejected");
        return;
      }

      setReason(status?.moderation_reason ?? null); // freundlicher KI-Satz bei Freigabe
      if (!anon && name.trim()) localStorage.setItem("minga.name", name.trim());
      if (!session) localStorage.setItem(POSTED_KEY, todayMunich());
      if (file) markDone("photo"); // Tagesfortschritt: Foto hochgeladen
      setPostedToday(true);
      setMoments((ms) => [
        {
          id,
          district_id: districtId,
          text,
          author_name: author ? profile?.name || author : null,
          author_avatar: author ? (profile?.avatar_path ?? null) : null,
          image_path,
          hearts: 0,
          created_at: new Date().toISOString(),
          day: todayMunich(),
        },
        ...ms,
      ]);
      setDraft("");
      removePhoto();
      setPhase("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Da ist was schiefgelaufen.");
      setPhase("idle");
    }
  }

  const busy = phase === "sending" || phase === "checking";

  return (
    <div className="flex flex-col gap-3.5">
      <div className="px-1 pt-1">
        <h1 className="font-display text-[28px] font-extrabold">Moment des Tages</h1>
        <div className="mt-1 text-sm text-[#555B66]">Was war heute schön? Ein Moment pro Tag.</div>
      </div>

      {postedToday && phase !== "rejected" ? (
        <section className="flex flex-col items-center gap-2 rounded-[20px] bg-white p-6 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-[#F7D9E4] text-[#B4235A]">
            <IconCheck />
          </span>
          <p className="font-display text-xl font-semibold">Dein Moment ist drin!</p>
          <p className="text-sm text-[#555B66]">
            {phase === "done" && reason ? reason : "Danke, dass du München ein bisschen schöner machst. Bis morgen!"}
          </p>
        </section>
      ) : (
        <section className="flex flex-col gap-3 rounded-[20px] bg-white p-4">
          <label htmlFor="moment-text" className="text-[15px] font-bold">
            Schreib was Eigenes
          </label>
          <textarea
            id="moment-text"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (phase === "rejected") setPhase("idle");
            }}
            rows={3}
            maxLength={280}
            disabled={busy}
            placeholder="z. B. Die Breze heute war noch warm …"
            className="w-full resize-none rounded-xl border border-[#C9CFD8] bg-[#FAFBFC] p-3 text-base leading-snug"
          />

          {preview && (
            <div className="relative overflow-hidden rounded-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Vorschau" className="max-h-56 w-full object-cover" />
              <button
                onClick={removePhoto}
                className="absolute top-2 right-2 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white"
              >
                Entfernen
              </button>
            </div>
          )}

          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => pick(e.target.files?.[0])}
          />

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <button
              onClick={() => fileInput.current?.click()}
              disabled={busy}
              className="flex min-h-11 items-center gap-1.5 rounded-xl border border-[#C9CFD8] px-3 text-sm font-semibold"
              style={{ background: file ? "#F7D9E4" : "#FFFFFF" }}
            >
              <IconCamera />
              {file ? "Foto angehängt" : "Foto hinzufügen"}
            </button>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium">
              <input
                type="checkbox"
                checked={anon}
                onChange={() => setAnon(!anon)}
                className="size-5 accent-[#B4235A]"
              />
              Anonym teilen
            </label>
          </div>

          {!anon && profile?.name && (
            <div className="flex items-center gap-2.5 rounded-xl bg-[#F3F5F8] px-3 py-2.5 text-sm">
              <AuthorAvatar name={profile.name} avatar={profile.avatar_path} size={32} />
              <span>
                Wird geteilt als <strong>{profile.name}</strong>
              </span>
            </div>
          )}
          {!anon && !profile?.name && (
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              placeholder="Dein Vorname"
              className="min-h-11 rounded-xl border border-[#C9CFD8] bg-[#FAFBFC] px-3 text-base"
            />
          )}

          {phase === "rejected" && (
            <div role="status" className="rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm leading-snug text-[#8F1D1D]">
              {reason ||
                "Die KI hat das nicht freigegeben. Hier geht's nur um schöne Momente – magst du's nochmal probieren?"}
            </div>
          )}
          {error && (
            <div role="alert" className="rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm text-[#8F1D1D]">
              {error}
            </div>
          )}

          <button
            onClick={submit}
            disabled={busy || draft.trim().length < 3}
            className="min-h-12 rounded-[14px] bg-[#B4235A] text-base font-bold text-white disabled:opacity-50"
          >
            {phase === "sending" ? "Wird gesendet …" : phase === "checking" ? "KI prüft deinen Moment …" : "Moment teilen"}
          </button>
          <div className="flex items-center gap-1.5 text-[13px] text-[#555B66]">
            <IconShield />
            Jeder Moment wird vor dem Veröffentlichen von der KI geprüft.
          </div>
        </section>
      )}

      {moments.map((m) => (
        <article key={m.id} className="overflow-hidden rounded-[20px] bg-white">
          {m.image_path && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl(m.image_path)} alt="" className="h-[180px] w-full object-cover" />
          )}
          <div className="flex flex-col gap-2 px-4 pt-3.5 pb-4">
            <p className="text-base leading-normal">{m.text}</p>
            <div className="flex items-center justify-between gap-2 text-[13px] text-[#555B66]">
              <span className="flex min-w-0 items-center gap-2">
                <AuthorAvatar name={m.author_name} avatar={m.author_avatar} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-[#15161A]">{m.author_name ?? "anonym"}</span>
                  <span className="block truncate">
                    {districtShort(m.district_id)} · {timeAgo(m.created_at)}
                  </span>
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-1 font-semibold text-[#18794E]">
                <IconCheck size={14} strokeWidth={2.4} /> KI-geprüft
              </span>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}