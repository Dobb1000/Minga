"use client";

import { useEffect, useState } from "react";

export type DailyTask = "news" | "challenge" | "photo" | "fact";

const TASKS: { id: DailyTask; label: string }[] = [
  { id: "news", label: "Neues" },
  { id: "challenge", label: "Challenge" },
  { id: "photo", label: "Foto" },
  { id: "fact", label: "Fakt" },
];

const EVENT = "minga-daily-progress";

/** One storage key per calendar day, so progress resets automatically at midnight. */
function todayKey() {
  const d = new Date();
  return `minga-daily-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function read(): DailyTask[] {
  try {
    return JSON.parse(localStorage.getItem(todayKey()) ?? "[]");
  } catch {
    return [];
  }
}

/** Call this from any page/component when the user finishes a task. */
export function markDone(task: DailyTask) {
  try {
    const done = read();
    if (done.includes(task)) return;
    localStorage.setItem(todayKey(), JSON.stringify([...done, task]));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* storage unavailable: ignore */
  }
}

export function DailyProgress() {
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
          color: "#1a1a1a",
        }}
      >
        <span>{complete ? "Alles geschafft!" : "Dein Tag"}</span>
        <span style={{ fontWeight: 500, color: "#6b6b7b" }}>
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
                  background: isDone ? "#FFC81E" : "#E3E4F0",
                  transition: "background 0.3s ease",
                }}
              />
              <div
                style={{
                  marginTop: 6,
                  fontSize: 12,
                  textAlign: "center",
                  fontWeight: isDone ? 700 : 500,
                  color: isDone ? "#1a1a1a" : "#8a8a9a",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {isDone ? "✓ " : ""}
                {t.label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
