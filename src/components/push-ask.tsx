"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type Ref } from "react";
import { enablePush, getPushState, syncPush } from "@/lib/push";
import { useAuth } from "./auth-provider";
import { useDistrict } from "./district-provider";

/**
 * Fragt, ob man Push-Benachrichtigungen will:
 *  - beim ersten Mal am Ende der Einführungstour (onboarding-tour.tsx)
 *  - direkt nach dem Registrieren (requestPushAsk())
 *  - sonst, solange Push auf diesem Gerät nicht eingerichtet ist, höchstens alle 3 Tage beim Öffnen der App
 */
const ASKED_KEY = "minga.pushAskedAt";
const FORCE_KEY = "minga.askPush";
const ASK_AGAIN_MS = 3 * 24 * 60 * 60 * 1000;

/** Nach dem Registrieren: beim nächsten Screen sofort fragen */
export function requestPushAsk() {
  try {
    sessionStorage.setItem(FORCE_KEY, "1");
  } catch {
    /* privater Modus */
  }
}

export function markPushAsked() {
  try {
    localStorage.setItem(ASKED_KEY, String(Date.now()));
    sessionStorage.removeItem(FORCE_KEY);
  } catch {
    /* privater Modus */
  }
}

/** Wurde in den letzten 3 Tagen schon gefragt? */
export function pushAskedRecently() {
  try {
    return Date.now() - Number(localStorage.getItem(ASKED_KEY) ?? 0) < ASK_AGAIN_MS;
  } catch {
    return false;
  }
}

/** Der Inhalt der Abfrage – auch von der Einführungstour benutzt */
export function PushAskCard({
  onYes,
  onLater,
  busy,
  note,
  primaryRef,
}: {
  onYes: () => void;
  onLater: () => void;
  busy?: boolean;
  note?: string | null;
  primaryRef?: Ref<HTMLButtonElement>;
}) {
  return (
    <>
      <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-[14px] bg-[#E3ECFA]">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1D5FBF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
      </span>
      <h2 id="push-ask-title" className="font-display text-[26px] leading-tight font-extrabold">
        Jeden Morgen München neu entdecken?
      </h2>
      <p className="text-base leading-normal">
        Um 7:30 Uhr bekommst du eine kurze Nachricht mit einem München-Fakt und deiner Tageschallenge. Mehr nicht.
      </p>
      <div className="flex items-start gap-3 rounded-[18px] bg-[#F3F5F8] p-3.5">
        <span aria-hidden="true" className="font-display flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-[#FFC81E] text-[17px] font-extrabold text-[#15161A]">
          m.
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[13px] text-[#555B66]">minga. · 7:30</span>
          <span className="text-[15px] font-bold">Stadtwunder des Tages</span>
          <span className="text-[15px] leading-snug">Die Wiesn begann mit einer Hochzeit. Und heute wartet deine Tageschallenge.</span>
        </div>
      </div>
      {note && <p className="rounded-[14px] bg-[#FDECEC] px-3.5 py-2.5 text-sm text-[#8F1D1D]">{note}</p>}
      <div className="flex flex-col gap-1 pt-1">
        <button
          ref={primaryRef}
          onClick={onYes}
          disabled={busy}
          className="min-h-14 rounded-full bg-[#FFC81E] text-lg font-bold text-[#15161A] disabled:opacity-60"
        >
          {busy ? "Einen Moment …" : "Ja, gerne"}
        </button>
        <button onClick={onLater} className="min-h-12 text-base font-semibold text-[#555B66]">
          {note ? "Schließen" : "Später"}
        </button>
      </div>
      <p className="text-center text-sm text-[#555B66]">Du kannst das jederzeit in den Einstellungen ändern.</p>
    </>
  );
}

/** Ja-Klick: Erlaubnis holen, Gerät anmelden. Gibt eine Fehlermeldung zurück oder null bei Erfolg/kein Bedarf. */
export async function answerYes(onEnabled?: () => void): Promise<string | null> {
  try {
    const state = await enablePush();
    markPushAsked();
    if (state === "on") {
      onEnabled?.();
      return null;
    }
    if (state === "denied") return "Benachrichtigungen sind blockiert – erlaube sie in den Einstellungen deines Geräts für minga.";
    if (state === "install") return "Auf dem iPhone geht das nur in der App vom Home-Bildschirm.";
    return null;
  } catch {
    return "Hat gerade nicht geklappt – du kannst es in den Einstellungen nochmal versuchen.";
  }
}

/** Globale Abfrage im App-Rahmen (Shell) */
export function PushPrompt() {
  const pathname = usePathname();
  const { session, updateProfile } = useAuth();
  const { pickerOpen } = useDistrict();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const primary = useRef<HTMLButtonElement>(null);
  const userId = session?.user.id;

  // Schon aktiviertes Gerät nach dem Login dem Konto zuordnen
  useEffect(() => {
    if (userId) syncPush();
  }, [userId]);

  useEffect(() => {
    if (open || pickerOpen) return;
    if (["/admin", "/login", "/registrieren"].some((p) => pathname.startsWith(p))) return;
    let forced = false;
    let tourDone = false;
    try {
      forced = sessionStorage.getItem(FORCE_KEY) === "1";
      tourDone = !!localStorage.getItem("minga.tour");
    } catch {
      return;
    }
    // Beim allerersten Mal fragt die Einführungstour selbst – außer direkt nach dem Registrieren
    if (!forced && (!tourDone || pushAskedRecently())) return;

    let cancelled = false;
    const t = setTimeout(async () => {
      if ((await getPushState()) !== "off") {
        if (forced) markPushAsked(); // schon aktiv, blockiert oder nicht möglich → nicht fragen
        return;
      }
      if (!cancelled) setOpen(true);
    }, forced ? 700 : 2500);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [pathname, pickerOpen, open]);

  useEffect(() => {
    if (open) primary.current?.focus();
  }, [open]);

  if (!open) return null;

  async function yes() {
    setBusy(true);
    const err = await answerYes(() => {
      if (session) updateProfile({ notify_morning: true });
    });
    setBusy(false);
    if (err) setNote(err);
    else setOpen(false);
  }

  function later() {
    markPushAsked();
    setOpen(false);
  }

  return (
    <div className="absolute inset-0 z-50 flex items-end bg-[rgba(14,15,18,0.74)]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="push-ask-title"
        className="flex w-full flex-col gap-3.5 rounded-t-[28px] bg-white px-5 pt-6 pb-[max(28px,env(safe-area-inset-bottom))]"
      >
        <PushAskCard onYes={yes} onLater={later} busy={busy} note={note} primaryRef={primary} />
      </div>
    </div>
  );
}
