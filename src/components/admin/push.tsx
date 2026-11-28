"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { PUSH_HINT, enablePush, getPushState, type PushState } from "@/lib/push";
import { getSupabase } from "@/lib/supabase/client";
import { Badge, Btn, Panel, input } from "./ui";

type Notify = (text: string, error?: boolean) => void;
type Stats = { devices: number; users: number; anonymous: number; mine: number; morning: number; challenge: number; moments: number };
type Target = "me" | "all" | "morning" | "challenge" | "moments";
type Result = { target: Target; total: number; sent: number; removed: number; failed: number; errors: string[] };

const LINKS = [
  { url: "/", label: "Start" },
  { url: "/neues", label: "Neues" },
  { url: "/wunder", label: "Stadtwunder" },
  { url: "/moment", label: "Moment" },
  { url: "/profil", label: "Profil" },
];

const PRESETS: { label: string; title: string; body: string; url: string; target: Target }[] = [
  { label: "🧪 Test", title: "Servus vom minga.-Team 👋", body: "Wenn du das liest, funktionieren Push-Nachrichten.", url: "/", target: "me" },
  { label: "☀️ Morgen-Push", title: "Guten Morgen, München! ☀️", body: "Schau, was heute Schönes in deinem Viertel passiert.", url: "/neues", target: "morning" },
  { label: "🎯 Challenge", title: "Deine Tageschallenge wartet 🎯", body: "Kleine Aufgabe, gute Laune – schaffst du sie heute?", url: "/", target: "challenge" },
  { label: "📸 Momente", title: "Neue Momente in deinem Viertel 📸", body: "Deine Nachbarschaft hat heute schöne Momente geteilt.", url: "/moment", target: "moments" },
];

export function AdminPush({ notify }: { notify: Notify }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [device, setDevice] = useState<PushState | null>(null);
  const [form, setForm] = useState({ title: PRESETS[0].title, body: PRESETS[0].body, url: "/", target: "me" as Target });
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await getSupabase().rpc("admin_push_stats");
    if (error) notify(error.message, true);
    else setStats(data as Stats);
    setDevice(await getPushState());
  }, [notify]);
  useEffect(() => {
    load();
  }, [load]);

  async function activate() {
    try {
      const s = await enablePush();
      setDevice(s);
      notify(s === "on" ? "Push auf diesem Gerät aktiv" : PUSH_HINT[s], s !== "on");
      load();
    } catch (e) {
      notify(`Push konnte nicht eingerichtet werden: ${e instanceof Error ? e.message : e}`, true);
    }
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    setSending(true);
    setResult(null);
    const { data, error } = await getSupabase().functions.invoke<Result>("send-push", { body: form });
    setSending(false);
    if (error) {
      let msg = error.message;
      try {
        const j = await (error as { context?: Response }).context?.json();
        if (j?.error) msg = j.error;
      } catch {
        /* keine JSON-Antwort */
      }
      return notify(`Push: ${msg}`, true);
    }
    if (!data) return notify("Push: keine Antwort", true);
    setResult(data);
    if (!data.total) notify("Keine Geräte in dieser Zielgruppe – erst Push auf einem Gerät aktivieren.", true);
    else notify(`Gesendet an ${data.sent} von ${data.total} Geräten`, data.failed > 0);
    load();
  }

  const count: Record<Target, number | undefined> = {
    me: stats?.mine,
    all: stats?.devices,
    morning: stats?.morning,
    challenge: stats?.challenge,
    moments: stats?.moments,
  };
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
      <Panel title="Push senden">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <Btn key={p.label} onClick={() => setForm({ title: p.title, body: p.body, url: p.url, target: p.target })}>
              {p.label}
            </Btn>
          ))}
        </div>
        <form onSubmit={send} className="flex flex-col gap-2.5">
          <input className={input} placeholder="Titel" value={form.title} onChange={set("title")} maxLength={80} required />
          <textarea className={`${input} py-2`} rows={2} placeholder="Text" value={form.body} onChange={set("body")} maxLength={240} />
          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#555B66]">
              Öffnet beim Antippen
              <select className={input} value={form.url} onChange={set("url")}>
                {LINKS.map((l) => (
                  <option key={l.url} value={l.url}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#555B66]">
              An wen
              <select className={input} value={form.target} onChange={set("target")}>
                <option value="me">Nur meine Geräte (Test) · {count.me ?? "…"}</option>
                <option value="all">Alle Geräte · {count.all ?? "…"}</option>
                <option value="morning">Morgen-Push an · {count.morning ?? "…"}</option>
                <option value="challenge">Tageschallenge an · {count.challenge ?? "…"}</option>
                <option value="moments">Neue Momente an · {count.moments ?? "…"}</option>
              </select>
            </label>
          </div>
          <Btn variant="yellow" type="submit" disabled={sending}>
            {sending ? "Sende …" : "Push senden"}
          </Btn>
        </form>
        {result && (
          <div className="rounded-2xl bg-[#F3F5F8] p-3 text-sm">
            <p className="font-semibold">
              Gesendet an {result.sent} von {result.total} Geräten
              {result.removed ? ` · ${result.removed} abgelaufene Abos entfernt` : ""}
              {result.failed ? ` · ${result.failed} Fehler` : ""}
            </p>
            {result.errors.map((err) => (
              <p key={err} className="mt-1 text-xs break-all text-[#B42318]">
                {err}
              </p>
            ))}
          </div>
        )}
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title="Dieses Gerät">
          <div className="flex items-center justify-between gap-3">
            <Badge color={device === "on" ? "#12513A" : "#555B66"} bg={device === "on" ? "#DFF2E8" : "#EEF0F3"}>
              {device ? PUSH_HINT[device] : "…"}
            </Badge>
            {device === "off" && (
              <Btn variant="dark" onClick={activate}>
                Aktivieren
              </Btn>
            )}
          </div>
          <p className="text-xs text-[#555B66]">
            Zum Testen hier oder in der App unter Profil → Einstellungen → Push-Benachrichtigungen aktivieren, dann „Nur meine
            Geräte“ senden. iPhone: nur in der installierten App (Home-Bildschirm), ab iOS 16.4.
          </p>
        </Panel>
        <Panel title="Abonnierte Geräte">
          {stats ? (
            <div className="grid grid-cols-2 gap-2 text-sm">
              <Stat label="Geräte gesamt" value={stats.devices} />
              <Stat label="Nutzer:innen" value={stats.users} />
              <Stat label="ohne Login" value={stats.anonymous} />
              <Stat label="meine Geräte" value={stats.mine} />
            </div>
          ) : (
            <div className="h-20 animate-pulse rounded-2xl bg-[#F3F5F8]" />
          )}
        </Panel>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-[#F3F5F8] p-3">
      <p className="font-display text-2xl font-extrabold">{value}</p>
      <p className="text-xs text-[#555B66]">{label}</p>
    </div>
  );
}
