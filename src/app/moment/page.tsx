"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { useAuth } from "@/components/auth-provider";
import { markDone, setTaskDone } from "@/components/daily-progress";
import { useDistrict } from "@/components/district-provider";
import { AuthorAvatar } from "@/components/author";
import { IconCamera, IconHeart, IconShield } from "@/components/icons";
import { DISTRICTS, districtShort } from "@/lib/districts";
import { getSupabase } from "@/lib/supabase/client";
import { MOMENT_COLS, type Moment } from "@/lib/types";
import { compressImage, imageUrl, timeAgo, todayMunich } from "@/lib/utils";

type Phase = "idle" | "sending" | "checking" | "rejected" | "done";
/** Ohne Konto: welche Momente deine sind (nur auf diesem Gerät) */
const MINE_KEY = "minga.moment.mine";

/** Ohne Konto: welche eigenen Momente wurden an welchem Tag geteilt (für „1 Moment pro Tag“) */
const MINE_DAYS_KEY = "minga.moment.days";
function readMineDays(): { id: string; day: string }[] {
  try {
    const v = JSON.parse(localStorage.getItem(MINE_DAYS_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => x && typeof x.id === "string" && typeof x.day === "string") : [];
  } catch {
    return [];
  }
}
function writeMineDays(list: { id: string; day: string }[]) {
  try {
    localStorage.setItem(MINE_DAYS_KEY, JSON.stringify(list.slice(0, 50)));
  } catch {
    /* privater Modus */
  }
}

/** Lösch-Schlüssel der eigenen Momente (auch ohne Konto) – nur auf diesem Gerät gespeichert */
const TOKENS_KEY = "minga.moment.tokens";
function readTokens(): Record<string, string> {
  try {
    const v = JSON.parse(localStorage.getItem(TOKENS_KEY) ?? "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}
function saveToken(id: string, token: string | null) {
  try {
    const all = readTokens();
    if (token) all[id] = token;
    else delete all[id];
    localStorage.setItem(TOKENS_KEY, JSON.stringify(all));
  } catch {
    /* privater Modus */
  }
}
const hasDeleteToken = (id: string) => typeof window !== "undefined" && !!readTokens()[id];

function readMine(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(MINE_KEY) ?? "[]");
    return Array.isArray(v) ? v : v?.id ? [v.id] : [];
  } catch {
    return [];
  }
}

export default function MomentPage() {
  const { districtId } = useDistrict();
  const { session, profile } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);
  const [moments, setMoments] = useState<Moment[]>([]);
  const [districtFilter, setDistrictFilter] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [anon, setAnon] = useState(true);
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [reason, setReason] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Eigene Momente (beliebig viele) – werden auf der Pinnwand markiert
  const [mine, setMine] = useState<string[]>([]);
  // eigene Momente mit Tag – solange heute einer existiert, gibt's kein Plus
  const [mineDays, setMineDays] = useState<{ id: string; day: string }[]>([]);
  const sharedToday = mineDays.some((m) => m.day === todayMunich());

  // Fortschrittsbalken: „Moment“ ist abgehakt, solange heute ein eigener Moment existiert
  // (auch wenn er auf einem anderen Gerät oder vor dem Neuladen geteilt wurde) – mit und ohne Konto
  useEffect(() => {
    if (sharedToday) markDone("photo");
  }, [sharedToday]);
  // Das Formular öffnet sich als Popup über das „+“ neben der Überschrift
  const [open, setOpen] = useState(false);
  // Pin-Animation: der gerade geteilte Moment fliegt an die Pinnwand, die anderen rutschen weiter
  const [freshId, setFreshId] = useState<string | null>(null);
  const noteEls = useRef(new Map<string, HTMLDivElement>());
  const prevRects = useRef<Map<string, DOMRect> | null>(null);
  const registerNote = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) noteEls.current.set(id, el);
    else noteEls.current.delete(id);
  }, []);

  useLayoutEffect(() => {
    const prev = prevRects.current;
    if (!prev) return;
    prevRects.current = null;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    noteEls.current.forEach((el, id) => {
      const a = prev.get(id);
      if (!a) return;
      const b = el.getBoundingClientRect();
      const dx = a.left - b.left;
      const dy = a.top - b.top;
      if (!dx && !dy) return;
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }], {
        duration: 600,
        delay: 80,
        easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
        fill: "backwards",
      });
    });
  }, [moments, phase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(localStorage.getItem("minga.name") ?? "");

    let active = true;
    const refreshMoments = async () => {
      let query = getSupabase()
        .from("moments")
        .select(MOMENT_COLS)
        .eq("status", "approved")
        .eq("day", todayMunich()); // um 0:00 startet die Pinnwand leer – jeder Tag neue Momente
      if (districtFilter !== null) query = query.eq("district_id", districtFilter);
      const { data, error } = await query.order("created_at", { ascending: false }).limit(30);
      if (error) {
        console.error("[moments] Pinnwand konnte nicht aktualisiert werden:", error);
        return;
      }
      if (active) setMoments((data as Moment[]) ?? []);
    };

    void refreshMoments();
    const refreshWhenVisible = () => {
      if (!document.hidden) void refreshMoments();
    };
    const timer = window.setInterval(refreshWhenVisible, 15_000);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [districtFilter]);

  // Eigene Momente: mit Konto übers Konto, ohne Konto übers Gerät
  useEffect(() => {
    if (!session) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMine(readMine());
      setMineDays(readMineDays());
      return;
    }
    getSupabase()
      .rpc("my_moments")
      .then(({ data }) => {
        const rows = (data as Moment[] | null) ?? [];
        setMine(rows.map((m) => m.id));
        setMineDays(rows.map((m) => ({ id: m.id, day: m.day })));
      });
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

  async function deleteMoment(id: string) {
    const deleteToken = readTokens()[id];
    if ((!session && !deleteToken) || deletingId) return;
    setDeletingId(id);
    setDeleteError(null);
    try {
      const { data, error } = await getSupabase().functions.invoke<{ success: boolean; warning?: string }>("delete-moment", {
        body: { moment_id: id, ...(deleteToken ? { delete_token: deleteToken } : {}) },
      });
      if (error) throw error;
      if (!data?.success) throw new Error("Der Moment konnte nicht gelöscht werden. Bitte versuch es erneut.");
      setMoments((items) => items.filter((item) => item.id !== id));
      setMine((items) => items.filter((item) => item !== id));
      setMineDays((items) => {
        const rest = items.filter((item) => item.id !== id); // gelöscht → heute wieder teilen möglich
        if (!rest.some((item) => item.day === todayMunich())) setTaskDone("photo", false); // und Haken wieder weg
        return rest;
      });
      writeMineDays(readMineDays().filter((item) => item.id !== id));
      localStorage.removeItem(`minga.heart.${id}`);
      saveToken(id, null);
      localStorage.setItem(MINE_KEY, JSON.stringify(readMine().filter((item) => item !== id)));
      if (data.warning) setDeleteError(data.warning);
    } catch (cause) {
      setDeleteError(cause instanceof Error ? cause.message : "Der Moment konnte nicht gelöscht werden.");
    } finally {
      setDeletingId(null);
    }
  }

  async function submit() {
    const text = draft.trim();
    if (text.length < 3) return;
    setError(null);
    setReason(null);
    setPhase("sending");
    const supabase = getSupabase();
    const id = crypto.randomUUID();
    const deleteToken = crypto.randomUUID(); // damit man den Moment später auch ohne Konto löschen kann
    saveToken(id, deleteToken);
    const author = anon ? null : name.trim() || null;

    try {
      let image_path: string | null = null;
      if (file) {
        const blob = await compressImage(file);
        image_path = `moments/${id}.jpg`;
        const { error: upErr } = await supabase.storage.from("posts").upload(image_path, blob, { contentType: "image/jpeg" });
        if (upErr) throw upErr;
      }

      const row = { id, district_id: districtId, text, author_name: author, image_path };
      let { error: insErr } = await supabase.from("moments").insert({ ...row, delete_token: deleteToken });
      // Fallback: Spalte delete_token noch nicht in der Datenbank (Migration fehlt) → ohne Lösch-Schlüssel teilen
      if (insErr && /delete_token/i.test(`${insErr.message} ${insErr.details ?? ""} ${insErr.hint ?? ""}`)) {
        console.warn("[moments] delete_token fehlt in der DB – bitte `npx supabase db push --remote`");
        saveToken(id, null);
        ({ error: insErr } = await supabase.from("moments").insert(row));
      }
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
      if (!session) localStorage.setItem(MINE_KEY, JSON.stringify([id, ...readMine()].slice(0, 200)));
      setMine((ids) => [id, ...ids]);
      setMineDays((items) => [{ id, day: todayMunich() }, ...items]);
      if (!session) writeMineDays([{ id, day: todayMunich() }, ...readMineDays()]);
      prevRects.current = new Map([...noteEls.current].map(([k, el]) => [k, el.getBoundingClientRect()]));
      setFreshId(id);
      markDone("photo"); // Tagesfortschritt: Foto hochgeladen
      if (districtFilter === null || districtFilter === districtId) {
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
      }
      setDraft("");
      removePhoto();
      setPhase("done");
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Da ist was schiefgelaufen.");
      setPhase("idle");
    }
  }

  const busy = phase === "sending" || phase === "checking";

  return (
    <div className="flex flex-col gap-3.5">
      <style>{PIN_KEYFRAMES}</style>
      <div className="flex items-center justify-between gap-3 px-1 pt-1">
        <div>
          <h1 className="font-display text-[28px] font-extrabold">Moment des Tages</h1>
          <div className="mt-1 text-sm text-[#555B66]">Was hat dich heute zum Lächeln gebracht?</div>
        </div>
        {sharedToday ? (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#FBE3EC] px-3 py-2 text-xs font-bold whitespace-nowrap text-[#B4235A]">
            ✓ Heute geteilt
          </span>
        ) : (
          <button
            onClick={() => setOpen(true)}
            aria-label="Neuen Moment teilen"
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#B4235A] text-white shadow-[0_6px_14px_rgba(180,35,90,0.35)]"
          >
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        )}
      </div>

      {phase === "rejected" && (
        <RejectedDialog
          reason={reason || "Die KI hat das nicht freigegeben. Hier geht's nur um schöne Momente – magst du's nochmal probieren?"}
          onClose={() => setPhase("idle")}
        />
      )}

      {open && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center bg-[rgba(14,15,18,0.55)] p-4"
          onClick={(e) => e.target === e.currentTarget && !busy && setOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="moment-sheet-title"
            onKeyDown={(e) => e.key === "Escape" && !busy && setOpen(false)}
            className="flex max-h-full w-full flex-col gap-3 overflow-y-auto rounded-[28px] bg-white p-5 shadow-2xl motion-safe:animate-[minga-sheet-in_240ms_ease-out]"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="moment-sheet-title" className="font-display text-xl font-bold">
                Neuer Moment
              </h2>
              <button
                onClick={() => setOpen(false)}
                disabled={busy}
                aria-label="Schließen"
                className="flex size-11 items-center justify-center rounded-full bg-[#F3F5F8] disabled:opacity-40"
              >
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>
            <label htmlFor="moment-text" className="text-[15px] font-bold">
              Was war heute schön?
            </label>
            <textarea
              id="moment-text"
              autoFocus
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
                className="flex min-h-11 items-center gap-1.5 rounded-xl border border-[#C9CFD8] px-3 text-sm font-semibold bg-white"
                style={file ? { background: "#F7D9E4", color: "#15161A" } : undefined}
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
        </div>
      )}

      <section aria-labelledby="pinnwand-titel" className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 id="pinnwand-titel" className="font-display text-lg font-bold">
            Pinnwand
          </h2>
          <label className="flex min-h-10 items-center gap-2 text-sm font-semibold text-[#555B66]">
            <span>Viertel</span>
            <select
              value={districtFilter ?? ""}
              onChange={(event) => {
                setMoments([]);
                setDistrictFilter(event.target.value ? Number(event.target.value) : null);
              }}
              className="min-h-10 max-w-48 rounded-xl border border-[#C9CFD8] bg-white px-3 text-sm font-semibold text-[#15161A]"
            >
              <option value="">Alle Viertel</option>
              {DISTRICTS.map((district) => (
                <option key={district.id} value={district.id}>
                  {district.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {moments.length > 0 ? (
          <Pinboard
            moments={moments}
            mine={mine}
            freshId={freshId}
            register={registerNote}
            canDelete={!!session}
            deletingId={deletingId}
            onDelete={deleteMoment}
          />
        ) : (
          <p className="rounded-2xl bg-white px-4 py-5 text-center text-sm text-[#555B66]">
            {districtFilter === null
              ? "Noch keine Momente auf der Pinnwand. Teile den ersten aus deinem Viertel!"
              : `Im Viertel ${districtShort(districtFilter)} gibt es noch keine Momente.`}
          </p>
        )}
        {deleteError && (
          <p role="alert" className="rounded-xl bg-[#FDECEC] px-3 py-2.5 text-sm text-[#8F1D1D]">
            {deleteError}
          </p>
        )}
      </section>
    </div>
  );
}
/* ---------------- Pinnwand ---------------- */

const COLORS = [
  { bg: "#DDF3E6", fg: "#12513A", pin: "#18794E" },
  { bg: "#E1ECFB", fg: "#17396E", pin: "#1D5FBF" },
  { bg: "#FFF1C2", fg: "#6B4E00", pin: "#E0A800" },
  { bg: "#ECE7FB", fg: "#3F2A99", pin: "#5B3FD1" },
  { bg: "#FCE5D3", fg: "#6B3608", pin: "#A34D00" },
];
const OWN = { bg: "#FBE3EC", fg: "#6E1838", pin: "#B4235A" };
/** Alle Zettel gleich rund */
const NOTE_RADIUS = "22px";
const TILTS = [-1.2, 0.9, -0.6, 1.3, -0.9, 0.5];

const PIN_KEYFRAMES = `
@keyframes minga-sheet-in {
  0% { opacity: 0; transform: translateY(16px) scale(0.94); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes minga-pin-drop {
  0% { opacity: 0; transform: translateY(-80px) scale(1.18) rotate(calc(var(--tilt) - 9deg)); }
  55% { opacity: 1; transform: translateY(8px) scale(0.97) rotate(calc(var(--tilt) + 2deg)); }
  78% { transform: translateY(-3px) scale(1.01) rotate(var(--tilt)); }
  100% { opacity: 1; transform: translateY(0) scale(1) rotate(var(--tilt)); }
}
@keyframes minga-pin-pop {
  0%, 50% { transform: translateX(-50%) scale(0); }
  72% { transform: translateX(-50%) scale(1.45); }
  100% { transform: translateX(-50%) scale(1); }
}`;

function hashId(id: string) {
  let h = 5381;
  for (let i = 0; i < id.length; i++) h = (h * 33) ^ id.charCodeAt(i);
  return h >>> 0;
}

function Pinboard({
  moments,
  mine,
  freshId,
  register,
  canDelete,
  deletingId,
  onDelete,
}: {
  moments: Moment[];
  mine: string[];
  freshId: string | null;
  register: (id: string, el: HTMLDivElement | null) => void;
  canDelete: boolean;
  deletingId: string | null;
  onDelete: (id: string) => void;
}) {
  // Lange Momente werden quer über die ganze Pinnwand gesteckt,
  // die kurzen dazwischen laufen weiter in zwei Spalten.
  // Damit neben einem einzelnen kurzen Zettel keine Lücke bleibt,
  // wartet ein langer Moment, bis die Spalten wieder gleich voll sind.
  const blocks: ({ wide: Moment } | { cols: [Moment[], Moment[]] })[] = [];
  let pending: Moment[] = [];
  let count = 0;
  const flush = () => {
    pending.forEach((w) => blocks.push({ wide: w }));
    pending = [];
  };
  for (const m of moments) {
    if (isWide(m)) {
      if (count % 2 === 0) {
        blocks.push({ wide: m });
        count = 0;
      } else pending.push(m);
      continue;
    }
    const last = blocks[blocks.length - 1];
    if (last && "cols" in last && count % 2 === 1) last.cols[1].push(m);
    else if (last && "cols" in last) last.cols[0].push(m);
    else blocks.push({ cols: [[m], []] });
    count++;
    if (count % 2 === 0) flush();
  }
  flush();
  const note = (m: Moment, wide = false) => (
    <div key={m.id} ref={(el) => register(m.id, el)}>
      <Note
        m={m}
        own={mine.includes(m.id)}
        fresh={m.id === freshId}
        wide={wide}
        canDelete={canDelete || hasDeleteToken(m.id)}
        deleting={deletingId === m.id}
        onDelete={() => onDelete(m.id)}
      />
    </div>
  );
  return (
    <div className="flex flex-col gap-4 pt-2">
      {blocks.map((b, i) =>
        "wide" in b ? (
          <div key={b.wide.id} className="px-1">
            {note(b.wide, true)}
          </div>
        ) : (
          <div key={`c${i}`} className="flex items-start gap-2.5">
            {b.cols.map((col, c) => (
              <div key={c} className={`flex min-w-0 flex-1 flex-col gap-3.5 ${c === 1 ? "pt-5" : ""}`}>
                {col.map((m) => note(m))}
              </div>
            ))}
          </div>
        ),
      )}
    </div>
  );
}

/** Ab dieser Länge passt ein Moment nicht mehr gut in eine halbe Spalte */
const WIDE_FROM = 110;
function isWide(m: Moment) {
  return m.text.length > WIDE_FROM;
}

function Note({
  m,
  own,
  fresh,
  wide = false,
  canDelete,
  deleting,
  onDelete,
}: {
  m: Moment;
  own: boolean;
  fresh: boolean;
  wide?: boolean;
  canDelete: boolean;
  deleting: boolean;
  onDelete: () => void;
}) {
  const h = hashId(m.id);
  const color = own ? OWN : COLORS[h % COLORS.length];
  // quer angesteckt: weniger schief, sonst kippt der breite Zettel optisch weg
  const tilt = wide ? TILTS[(h >>> 6) % TILTS.length] * 0.45 : TILTS[(h >>> 6) % TILTS.length];
  const pinStyle = (extra: CSSProperties): CSSProperties => ({
    background: color.pin,
    boxShadow: "0 3px 4px rgba(21,22,26,0.3), inset -3px -3px 0 rgba(0,0,0,0.18)",
    ...extra,
  });

  return (
    <article
      className={`light-surface relative flex flex-col gap-2.5 pt-5 pb-3.5 ${wide ? "px-5" : "px-3.5"} ${
        fresh ? "motion-safe:animate-[minga-pin-drop_750ms_cubic-bezier(0.2,0.9,0.3,1)_both]" : ""
      }`}
      style={{ background: color.bg, borderRadius: NOTE_RADIUS, transform: `rotate(${tilt}deg)`, "--tilt": `${tilt}deg` } as CSSProperties}
    >
      {/* Pinnnadel – breite Zettel bekommen zwei, links und rechts */}
      {wide ? (
        <>
          <span
            aria-hidden="true"
            className={`absolute -top-1.5 left-5 size-4 rounded-full ${fresh ? "motion-safe:animate-[minga-pin-pop_900ms_ease-out_both]" : ""}`}
            style={pinStyle({ transform: "translateX(-50%)" })}
          />
          <span
            aria-hidden="true"
            className={`absolute -top-1.5 right-5 size-4 rounded-full ${fresh ? "motion-safe:animate-[minga-pin-pop_1050ms_ease-out_both]" : ""}`}
            style={pinStyle({ transform: "translateX(50%)" })}
          />
        </>
      ) : (
        <span
          aria-hidden="true"
          className={`absolute -top-1.5 left-1/2 size-4 rounded-full ${fresh ? "motion-safe:animate-[minga-pin-pop_900ms_ease-out_both]" : ""}`}
          style={pinStyle({ transform: "translateX(-50%)" })}
        />
      )}
      {own && (
        <div className="flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <span
            className="inline-flex shrink-0 items-center rounded-full px-3 py-1.5 text-[11px] leading-none font-bold whitespace-nowrap text-white"
            style={{ background: color.pin }}
          >
            Dein Moment
          </span>
          {canDelete && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Möchtest du diesen Moment wirklich löschen?")) onDelete();
              }}
              disabled={deleting}
              className="min-h-8 shrink-0 rounded-full px-1 text-xs font-semibold whitespace-nowrap text-[#8F1D1D] underline underline-offset-2 disabled:opacity-60"
            >
              {deleting ? "Wird gelöscht …" : "Löschen"}
            </button>
          )}
        </div>
      )}
      {m.image_path && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={imageUrl(m.image_path)} alt="" className="max-h-40 w-full rounded-xl object-cover" />
      )}
      <p className="font-display text-base leading-snug font-semibold">„{m.text}“</p>
      <div className="flex items-center gap-1.5 text-xs" style={{ color: color.fg }}>
        <AuthorAvatar name={m.author_name} avatar={m.author_avatar} size={22} />
        <span className="min-w-0 truncate">
          <strong className="text-[#15161A]">{m.author_name ?? "Anonym"}</strong> · {districtShort(m.district_id)}
        </span>
      </div>
      <div className="-mt-1.5 flex items-center justify-between gap-2">
        <span className="text-[11px]" style={{ color: color.fg }}>
          {timeAgo(m.created_at)}
        </span>
        <LikeButton m={m} color={color.pin} />
      </div>
    </article>
  );
}

/** Like unten rechts – der Moment mit den meisten Likes kommt auf die Startseite */
function LikeButton({ m, color }: { m: Moment; color: string }) {
  const [liked, setLiked] = useState(false);
  const [count, setCount] = useState(m.hearts);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLiked(localStorage.getItem(`minga.heart.${m.id}`) === "1");
  }, [m.id]);

  const like = async () => {
    const next = !liked;
    const key = `minga.heart.${m.id}`;
    setLiked(next);
    setCount((c) => Math.max(0, c + (next ? 1 : -1)));
    if (next) localStorage.setItem(key, "1");
    else localStorage.removeItem(key);
    const { data, error } = await getSupabase().rpc(next ? "heart_moment" : "unheart_moment", { p_id: m.id });
    if (error) {
      // zurückrollen, wenn der Server nicht mitmacht
      setLiked(!next);
      setCount((c) => Math.max(0, c + (next ? -1 : 1)));
      if (next) localStorage.removeItem(key);
      else localStorage.setItem(key, "1");
      return;
    }
    if (typeof data === "number") setCount(data);
  };

  return (
    <button
      onClick={like}
      aria-pressed={liked}
      aria-label={liked ? `Like zurücknehmen, ${count} Likes` : `Gefällt mir, ${count} Likes`}
      className="-mr-1.5 -mb-1.5 flex min-h-9 items-center gap-1 rounded-full bg-white/70 px-2.5 text-xs font-bold transition-transform active:scale-90"
      style={{ color }}
    >
      <IconHeart size={14} strokeWidth={2.4} className={liked ? "fill-current" : ""} />
      {count}
    </button>
  );
}

/** Popup, wenn die KI einen Moment ablehnt: Warnsymbol, Nachricht, „OK“ */
function RejectedDialog({ reason, onClose }: { reason: string; onClose: () => void }) {
  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[rgba(14,15,18,0.6)] p-6"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="rejected-title"
        aria-describedby="rejected-text"
        onKeyDown={(e) => e.key === "Escape" && onClose()}
        className="flex w-full max-w-[320px] flex-col items-center gap-3 rounded-[28px] bg-white px-6 pt-7 pb-5 text-center shadow-2xl motion-safe:animate-[minga-sheet-in_240ms_ease-out]"
      >
        <span className="flex size-16 items-center justify-center rounded-full bg-[#FFF6D6] text-[#A37800]">
          <svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.3 3.9 1.8 18.2A2 2 0 0 0 3.5 21h17a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0z" />
            <path d="M12 9v4.5" />
            <path d="M12 17.2h.01" />
          </svg>
        </span>
        <h2 id="rejected-title" className="font-display text-xl font-extrabold">
          Nicht freigegeben
        </h2>
        <p id="rejected-text" className="text-[15px] leading-snug text-[#3A3F48]">
          {reason}
        </p>
        <button
          autoFocus
          onClick={onClose}
          className="mt-2 min-h-12 w-full rounded-[14px] bg-[#FFC81E] text-base font-bold text-[#15161A]"
        >
          OK
        </button>
      </div>
    </div>
  );
}
