"use client";

import { useEffect, useState } from "react";

export type DailyTask = "news" | "challenge" | "photo" | "fact";

const TASKS: { id: DailyTask; label: string }[] = [
  { id: "news", label: "Neues" },
  { id: "challenge", label: "Challenge" },
  { id: "photo", label: "Moment" },
  { id: "fact", label: "Fakt" },
];

const EVENT = "minga-daily-progress";

/** Ein Speicher-Schlüssel pro Tag, damit der Fortschritt um Mitternacht zurückgesetzt wird. */
function todayKey() {
  const d = new Date();
  return `minga-daily-v2-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function read(): DailyTask[] {
  try {
    return JSON.parse(localStorage.getItem(todayKey()) ?? "[]");
  } catch {
    return [];
  }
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

export function DailyProgress() {
  const done = useDailyDone();
  const count = done.length;
  const complete = count === TASKS.length;

  return (
    <div style={{ padding: "0 4px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          marginBottom: 8,
          fontSize: 14,
          fontWeight: 600,
          color: "#15161A",
        }}
      >
        <span>{complete ? "Alles geschafft!" : "Dein Tag"}</span>
        <span style={{ fontWeight: 600, color: complete ? GREEN : RED }}>
          {count} von {TASKS.length}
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
    </div>
  );
}