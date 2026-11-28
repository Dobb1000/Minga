"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { districtShort } from "@/lib/districts";
import { useAuth } from "./auth-provider";
import { useDistrict } from "./district-provider";
import { IconCheck } from "./icons";

/**
 * Einführung beim ersten Öffnen: gelbe Kreise zeigen, wo was ist.
 * Läuft einmal pro Gerät (localStorage), sobald ein Viertel gewählt ist – mit und ohne Konto.
 * Zum Vorführen nochmal starten: /?tour
 */
const KEY = "minga.tour";

type Step = {
  /** data-tour-Ziele, das erste gefundene gilt */
  target: string[];
  title: string;
  text?: string;
  list?: { label: string; color: string; text: string }[];
};

const STEPS: Step[] = [
  {
    target: ["viertel"],
    title: "Dein Viertel",
    text: "Tipp hier, um dein Viertel zu wechseln. Termine, Lächel-Index und das Challenge-Ranking passen sich daran an.",
  },
  {
    target: ["progress"],
    title: "Dein Tag",
    text: "Vier kleine Dinge pro Tag: eine gute Nachricht lesen, die Challenge schaffen, einen Moment teilen und Münchens Fakten entdecken. Die Leiste füllt sich mit.",
  },
  {
    target: ["moment", "moment-card"],
    title: "Moment des Tages",
    text: "Das schönste Erlebnis von heute, geteilt von Leuten aus München. Tipp drauf, und du siehst alle Momente auf der Pinnwand.",
  },
  {
    target: ["challenge"],
    title: "Tageschallenge",
    text: "Jeden Tag eine kleine Aufgabe. Erst wenn du sie geschafft hast, tippst du auf den Haken – dann zählt sie für dein Viertel im Ranking.",
  },
  {
    target: ["tabs"],
    title: "Alles Weitere findest du unten",
    list: [
      { label: "Neues", color: "#15161A", text: "Gute Nachrichten aus München, kurz erklärt" },
      { label: "Stadtwunder", color: "#1D5FBF", text: "Tägliche Fakten, Tipps und Zahlen aus München" },
      { label: "Moment", color: "#B4235A", text: "Teil, was dich heute gefreut hat" },
    ],
  },
  {
    target: ["profil"],
    title: "Dein Profil",
    text: "Hier findest du deine Streaks, Abzeichen und Momente. In den Einstellungen kannst du alles anpassen.",
  },
];

type Rect = { x: number; y: number; w: number; h: number };

function findTarget(names: string[]) {
  for (const n of names) {
    const el = document.querySelector<HTMLElement>(`[data-tour="${n}"]`);
    if (el) return el;
  }
  return null;
}

function toRect(r: DOMRect): Rect {
  return { x: r.left, y: r.top, w: r.width, h: r.height };
}

/** Der App-Rahmen (auf dem Desktop schmaler als das Fenster) */
function appFrame(): Rect {
  const el = document.getElementById("main")?.parentElement;
  return el ? toRect(el.getBoundingClientRect()) : { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
}

export function OnboardingTour() {
  const { districtId, ready, pickerOpen } = useDistrict();
  const { session, updateProfile } = useAuth();
  const [phase, setPhase] = useState<"off" | "tour" | "push" | "done">("off");
  const [steps, setSteps] = useState<Step[]>([]);
  const [i, setI] = useState(0);
  const [box, setBox] = useState<Rect | null>(null);
  const [frame, setFrame] = useState<Rect | null>(null);
  const [vh, setVh] = useState(0);
  const primary = useRef<HTMLButtonElement>(null);

  // Start: erst wenn ein Viertel gewählt ist und die Startseite ihre Inhalte geladen hat
  useEffect(() => {
    if (!ready || districtId === null || pickerOpen) return;
    const force = new URLSearchParams(window.location.search).has("tour");
    if (!force && localStorage.getItem(KEY)) return;

    let cancelled = false;
    const started = Date.now();
    let timer: ReturnType<typeof setTimeout>;
    const poll = () => {
      if (cancelled) return;
      const found = STEPS.filter((s) => findTarget(s.target));
      if (found.length === STEPS.length || Date.now() - started > 3000) {
        if (!found.length) return;
        setSteps(found);
        setI(0);
        setPhase("tour");
        return;
      }
      timer = setTimeout(poll, 150);
    };
    timer = setTimeout(poll, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [ready, districtId, pickerOpen]);

  const measure = useCallback(() => {
    setFrame(appFrame());
    setVh(window.innerHeight);
    const step = steps[i];
    const el = phase === "tour" && step ? findTarget(step.target) : null;
    if (!el) return setBox(null);
    el.scrollIntoView({ block: "nearest" });
    setBox(toRect(el.getBoundingClientRect()));
  }, [phase, steps, i]);

  useEffect(() => {
    if (phase === "off") return;
    const raf = requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
    };
  }, [phase, measure]);

  useEffect(() => {
    if (phase === "tour" || phase === "push") primary.current?.focus();
  }, [phase, i, box]);

  // „Fertig“-Hinweis blendet sich selbst aus
  useEffect(() => {
    if (phase !== "done") return;
    const t = setTimeout(() => setPhase("off"), 5000);
    return () => clearTimeout(t);
  }, [phase]);

  const close = () => {
    localStorage.setItem(KEY, "1");
    setPhase("off");
  };
  const next = () => (i + 1 < steps.length ? setI(i + 1) : setPhase("push"));
  const finish = () => {
    localStorage.setItem(KEY, "1");
    setPhase("done");
  };
  const enablePush = async () => {
    localStorage.setItem("minga.notify_morning", "1");
    if (session) updateProfile({ notify_morning: true });
    try {
      if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission();
    } catch {
      /* Browser ohne Benachrichtigungen: egal */
    }
    finish();
  };

  if (phase === "off" || !frame) return null;

  const ring = `@keyframes minga-tour-ring{0%{transform:scale(1);opacity:.95}100%{transform:scale(1.3);opacity:0}}`;
  const bubbleW = Math.min(frame.w - 32, 400);
  const bubbleX = frame.x + (frame.w - bubbleW) / 2;

  /* ---------- Morgen-Nachricht ---------- */
  if (phase === "push") {
    return (
      <div className="fixed inset-0 z-50 bg-[rgba(14,15,18,0.74)]">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tour-push-title"
          className="absolute flex flex-col gap-3.5 rounded-t-[28px] bg-white px-5 pt-6 pb-7"
          style={{ left: frame.x, width: frame.w, bottom: vh - (frame.y + frame.h) }}
        >
          <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-[14px] bg-[#E3ECFA]">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1D5FBF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </svg>
          </span>
          <h2 id="tour-push-title" className="font-display text-[26px] leading-tight font-extrabold">
            Jeden Morgen München neu entdecken?
          </h2>
          <p className="text-base leading-normal">
            Um 7:30 Uhr bekommst du eine kurze Nachricht mit einem München-Fakt und deiner Tageschallenge. Mehr nicht.
          </p>
          <div className="flex items-start gap-3 rounded-[18px] bg-[#F3F5F8] p-3.5">
            <span aria-hidden="true" className="font-display flex size-[38px] shrink-0 items-center justify-center rounded-[10px] bg-[#FFC81E] text-[17px] font-extrabold">
              m.
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[13px] text-[#555B66]">minga. · 7:30</span>
              <span className="text-[15px] font-bold">Stadtwunder des Tages</span>
              <span className="text-[15px] leading-snug">Die Wiesn begann mit einer Hochzeit. Und heute wartet deine Tageschallenge.</span>
            </div>
          </div>
          <div className="flex flex-col gap-1 pt-1">
            <button ref={primary} onClick={enablePush} className="min-h-14 rounded-full bg-[#FFC81E] text-lg font-bold text-[#15161A]">
              Ja, gerne
            </button>
            <button onClick={finish} className="min-h-12 text-base font-semibold text-[#555B66]">
              Später
            </button>
          </div>
          <p className="text-center text-sm text-[#555B66]">Du kannst das jederzeit in den Einstellungen ändern.</p>
        </div>
      </div>
    );
  }

  /* ---------- Fertig ---------- */
  if (phase === "done") {
    return (
      <div
        role="status"
        className="fixed z-50 flex items-center gap-3.5 rounded-[22px] bg-[#15161A] px-[18px] py-4 text-white shadow-xl"
        style={{ left: bubbleX, width: bubbleW, bottom: vh - (frame.y + frame.h) + 104 }}
      >
        <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#FFC81E] text-[#15161A]">
          <IconCheck size={22} />
        </span>
        <span className="text-base font-bold">Fertig! Viel Spaß in {districtShort(districtId)}.</span>
      </div>
    );
  }

  /* ---------- Kreise ---------- */
  const raw = steps[i];
  if (!raw || !box) return null;
  const step =
    raw.target[0] === "profil" && !session
      ? {
          ...raw,
          title: "Dein Konto – freiwillig",
          text: "Du kannst alles ohne Konto nutzen. Mit Konto sammelst du Streaks und Abzeichen und findest deine Momente wieder.",
        }
      : raw;

  const small = box.w <= 80 && box.h <= 80;
  const d = Math.max(box.w, box.h) + 20;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  // Große Ziele (z. B. die Tab-Leiste) bleiben innerhalb des App-Rahmens, damit der Ring ganz zu sehen ist
  const left = Math.max(frame.x + 8, box.x - 8);
  const top = Math.max(frame.y + 8, box.y - 8);
  const right = Math.min(frame.x + frame.w - 8, box.x + box.w + 8);
  const bottom = Math.min(frame.y + frame.h - 8, box.y + box.h + 8);
  const spot = small
    ? { left: cx - d / 2, top: cy - d / 2, width: d, height: d, borderRadius: d / 2 }
    : { left, top, width: right - left, height: bottom - top, borderRadius: Math.min(28, (bottom - top) / 2) };
  const below = cy < frame.y + frame.h / 2;
  const caretX = Math.max(20, Math.min(bubbleW - 40, cx - bubbleX - 10));
  const bubblePos = below ? { top: spot.top + spot.height + 18 } : { bottom: vh - spot.top + 18 };

  return (
    <div className="fixed inset-0 z-50">
      <style>{ring}</style>
      {/* Spotlight: alles außer dem Ziel wird abgedunkelt */}
      <div
        aria-hidden="true"
        className="absolute transition-all duration-300 ease-out"
        style={{ ...spot, boxShadow: "0 0 0 9999px rgba(14,15,18,0.74)" }}
      />
      <div
        aria-hidden="true"
        className="absolute border-[3px] border-[#FFC81E] transition-all duration-300 ease-out"
        style={{ left: spot.left - 4, top: spot.top - 4, width: spot.width + 8, height: spot.height + 8, borderRadius: spot.borderRadius + 4 }}
      />
      <div
        aria-hidden="true"
        className="absolute border-[3px] border-[#FFC81E] motion-safe:animate-[minga-tour-ring_1.6s_ease-out_infinite]"
        style={{ left: spot.left - 4, top: spot.top - 4, width: spot.width + 8, height: spot.height + 8, borderRadius: spot.borderRadius + 4 }}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        onKeyDown={(e) => e.key === "Escape" && close()}
        className="absolute flex flex-col gap-2.5 rounded-3xl bg-white p-5 text-[#15161A]"
        style={{ left: bubbleX, width: bubbleW, ...bubblePos }}
      >
        <span
          aria-hidden="true"
          className="absolute size-5 rotate-45 rounded-[3px] bg-white"
          style={below ? { top: -8, left: caretX } : { bottom: -8, left: caretX }}
        />
        <div className="relative flex items-center justify-between">
          <span className="label-caps text-[#555B66]">
            Schritt {i + 1} von {steps.length}
          </span>
          <button onClick={close} className="min-h-11 text-[15px] font-semibold text-[#555B66]">
            Überspringen
          </button>
        </div>
        <h2 id="tour-title" className="font-display text-2xl leading-tight font-extrabold">
          {step.title}
        </h2>
        {step.text && <p className="text-base leading-normal">{step.text}</p>}
        {step.list && (
          <dl className="flex flex-col gap-2.5">
            {step.list.map((l) => (
              <div key={l.label} className="flex items-start gap-3">
                <dt className="min-w-[104px] shrink-0 text-[15px] font-bold" style={{ color: l.color }}>
                  {l.label}
                </dt>
                <dd className="text-[15px] leading-snug">{l.text}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="flex items-center justify-between pt-1.5">
          <div aria-hidden="true" className="flex gap-1.5">
            {steps.map((s, n) => (
              <span key={s.title} className={`h-2 rounded-full ${n === i ? "w-[22px] bg-[#15161A]" : "w-2 bg-[#D5D9E0]"}`} />
            ))}
          </div>
          <div className="flex items-center gap-1">
            {i > 0 && (
              <button onClick={() => setI(i - 1)} className="min-h-12 px-3.5 text-base font-semibold text-[#555B66]">
                Zurück
              </button>
            )}
            <button ref={primary} onClick={next} className="min-h-12 rounded-full bg-[#FFC81E] px-[26px] text-[17px] font-bold text-[#15161A]">
              Weiter
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
