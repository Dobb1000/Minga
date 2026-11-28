"use client";

import { useEffect, useRef, useState } from "react";

export type DailyTask = "news" | "challenge" | "photo" | "fact";

const TASKS: { id: DailyTask; label: string }[] = [
  { id: "news", label: "Neues" },
  { id: "challenge", label: "Challenge" },
  { id: "photo", label: "Moment" },
  { id: "fact", label: "Fakt" },
];

const EVENT = "minga-daily-progress";
const STREAK_KEY = "minga-streak-v1";
const DEBUG_KEY = "minga-debug-day-offset";

/** "Jetzt". Nur zum Testen: mit localStorage "minga-debug-day-offset" = 1 springt die App einen Tag vor. */
function now() {
  if (process.env.NODE_ENV !== "production") {
    const off = Number(localStorage.getItem(DEBUG_KEY) ?? 0);
    if (off) return new Date(Date.now() + off * 86400000);
  }
  return new Date();
}

/** Ein Speicher-Schlüssel pro Tag, damit der Fortschritt um Mitternacht zurückgesetzt wird. */
function todayKey() {
  const d = now();
  return `minga-daily-v2-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

/** Datum als YYYY-MM-DD, offset = Tage in die Vergangenheit (0 = heute) */
function dayStr(offset = 0) {
  const d = now();
  d.setDate(d.getDate() - offset);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function read(): DailyTask[] {
  try {
    return JSON.parse(localStorage.getItem(todayKey()) ?? "[]");
  } catch {
    return [];
  }
}

/** Tage, an denen ALLE Aufgaben erledigt waren */
function readCompleted(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(STREAK_KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/** Anzahl aufeinanderfolgender Tage mit vollständigem Fortschritt.
 *  Ist heute noch nicht fertig, zählt die Serie bis gestern weiter.
 *  forceToday = true: heute wird sofort mitgezählt (ohne auf den Speicher zu warten). */
function computeStreak(forceToday = false): number {
  const days = new Set(readCompleted());
  if (forceToday) days.add(dayStr(0));
  let offset = days.has(dayStr(0)) ? 0 : 1;
  let n = 0;
  while (days.has(dayStr(offset))) {
    n++;
    offset++;
  }
  return n;
}

/** Aufgabe als erledigt (true) oder nicht erledigt (false) setzen. */
export function setTaskDone(task: DailyTask, value: boolean) {
  // Nur in der Entwicklung: zeigt in der Konsole, welche Datei die Aufgabe abgehakt hat
  if (process.env.NODE_ENV !== "production") console.trace("[daily-progress]", task, value);
  try {
    const done = read();
    if (done.includes(task) === value) return;
    const next = value ? [...done, task] : done.filter((t) => t !== task);
    localStorage.setItem(todayKey(), JSON.stringify(next));

    // Streak: heute zählt nur, wenn alle Aufgaben erledigt sind
    const today = dayStr(0);
    const completed = readCompleted().filter((d) => d !== today);
    if (next.length === TASKS.length) completed.push(today);
    localStorage.setItem(STREAK_KEY, JSON.stringify(completed.slice(-400)));

    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* Speicher nicht verfügbar: ignorieren */
  }
}

/** Aufrufen, wenn der Nutzer eine Aufgabe erledigt hat. */
export function markDone(task: DailyTask) {
  setTaskDone(task, true);
}

/** Liste der heute erledigten Aufgaben (aktualisiert sich live). */
export function useDailyDone() {
  const [done, setDone] = useState<DailyTask[]>([]);
  useEffect(() => {
    const sync = () => setDone(read());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return done;
}

/** Aktuelle Serie in Tagen (aktualisiert sich sofort; null, bis sie geladen ist). */
export function useStreak(todayComplete = false): number | null {
  const [streak, setStreak] = useState<number | null>(null);
  useEffect(() => {
    const sync = () => setStreak(computeStreak(todayComplete));
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [todayComplete]);
  return streak;
}

const RED = "#D93B3B";
const GREEN = "#18794E";

function Mark({ done }: { done: boolean }) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: 16,
        height: 16,
        borderRadius: 999,
        background: done ? GREEN : RED,
        flexShrink: 0,
        transition: "background 0.3s ease",
      }}
    >
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        {done ? <path d="M5 12l5 5L20 7" /> : <path d="M6 6l12 12M18 6L6 18" />}
      </svg>
    </span>
  );
}

function StreakBadge({ streak }: { streak: number }) {
  const active = streak > 0;
  // Kleine Animation, sobald die Serie steigt (nicht beim ersten Laden)
  const prev = useRef<number | null>(null);
  const bump = prev.current !== null && streak > prev.current;
  useEffect(() => {
    prev.current = streak;
  }, [streak]);

  return (
    <span
      key={streak}
      role="img"
      aria-label={`${streak} ${streak === 1 ? "Tag" : "Tage"} in Folge`}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        padding: "3px 10px 3px 8px",
        borderRadius: 999,
        background: active ? "var(--minga-yellow-tint)" : "var(--minga-chip)",
        color: active ? "var(--minga-yellow-text)" : "#8A93A0",
        fontSize: 13,
        fontWeight: 700,
        animation: bump ? "minga-streak-pop 600ms cubic-bezier(0.2, 0.9, 0.3, 1.4)" : undefined,
      }}
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill={active ? "#F2A33A" : "#B7BEC8"} aria-hidden="true">
        <path d="M12 2c.6 3.2-1.2 4.9-2.8 6.6C7.6 10.3 6 12 6 14.8 6 18.2 8.7 21 12 21s6-2.8 6-6.2c0-2.3-1.2-4-2.4-5.3-.3 1.2-1 2-1.9 2.4.5-3.8-.7-7.6-1.7-9.9z" />
      </svg>
      {streak} {streak === 1 ? "Tag" : "Tage"}
    </span>
  );
}

/** NUR ZUM TESTEN (erscheint nur im Entwicklungsmodus, `npm run dev`). Später einfach löschen. */
function DevControls() {
  const [off, setOff] = useState(0);
  useEffect(() => {
    setOff(Number(localStorage.getItem(DEBUG_KEY) ?? 0));
  }, []);
  const jump = (n: number) => {
    if (n) localStorage.setItem(DEBUG_KEY, String(n));
    else localStorage.removeItem(DEBUG_KEY);
    location.reload();
  };
  const btn = {
    padding: "4px 10px",
    borderRadius: 999,
    border: "1px solid var(--minga-line)",
    background: "var(--minga-card)",
    fontSize: 12,
    fontWeight: 600,
    color: "var(--minga-text)",
  } as const;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 10, fontSize: 12, color: "var(--minga-muted)" }}>
      <span>Test: Tag {off >= 0 ? "+" : ""}{off}</span>
      <button style={btn} onClick={() => jump(off + 1)}>+1 Tag</button>
      <button style={btn} onClick={() => TASKS.forEach((t) => setTaskDone(t.id, true))}>Alle erledigen</button>
      <button style={btn} onClick={() => jump(0)}>Zurück zu heute</button>
    </div>
  );
}

export function DailyProgress() {
  const done = useDailyDone();
  const count = done.length;
  const complete = count === TASKS.length;
  const streak = useStreak(complete); // gleiche Berechnung wie der Balken: steigt sofort

  return (
    <div style={{ padding: "0 4px" }}>
      <style>{`@keyframes minga-streak-pop {
        0% { transform: scale(1); }
        40% { transform: scale(1.35); }
        100% { transform: scale(1); }
      }`}</style>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
          marginBottom: 8,
          fontSize: 14,
          fontWeight: 600,
          color: "var(--minga-text)",
        }}
      >
        <span>{complete ? "Alles geschafft!" : "Dein Tag"}</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
          {streak !== null && <StreakBadge streak={streak} />}
          <span style={{ fontWeight: 600, color: complete ? GREEN : RED }}>
            {count} von {TASKS.length}
          </span>
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Tagesfortschritt"
        aria-valuemin={0}
        aria-valuemax={TASKS.length}
        aria-valuenow={count}
        style={{ display: "flex", gap: 6 }}
      >
        {TASKS.map((t) => {
          const isDone = done.includes(t.id);
          return (
            <div key={t.id} style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  height: 8,
                  borderRadius: 999,
                  background: isDone ? GREEN : RED,
                  transition: "background 0.3s ease",
                }}
              />
              <div
                style={{
                  marginTop: 6,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  fontSize: 12,
                  fontWeight: 600,
                  color: isDone ? GREEN : RED,
                  minWidth: 0,
                }}
              >
                <Mark done={isDone} />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.label}</span>
              </div>
            </div>
          );
        })}
      </div>
      {process.env.NODE_ENV !== "production" && <DevControls />}
    </div>
  );
}