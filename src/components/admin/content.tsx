"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { DISTRICTS, districtShort } from "@/lib/districts";
import { getSupabase } from "@/lib/supabase/client";
import { CATEGORY } from "@/lib/theme";
import type { Category, EventItem, News } from "@/lib/types";
import { todayMunich } from "@/lib/utils";
import { Badge, Btn, ConfirmBtn, Panel, STATUS_BADGE, fmtDateTime, input } from "./ui";

type Notify = (text: string, error?: boolean) => void;
const TABS = ["Nachrichten", "Challenges", "Termine", "Fakten"] as const;

export function AdminContent({ notify }: { notify: Notify }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Nachrichten");
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        {TABS.map((t) => (
          <Btn key={t} variant={tab === t ? "dark" : "light"} onClick={() => setTab(t)}>
            {t}
          </Btn>
        ))}
      </div>
      {tab === "Nachrichten" && <NewsAdmin notify={notify} />}
      {tab === "Challenges" && <ChallengesAdmin notify={notify} />}
      {tab === "Termine" && <EventsAdmin notify={notify} />}
      {tab === "Fakten" && <FactsAdmin notify={notify} />}
    </div>
  );
}

/* ---------------- Nachrichten ---------------- */
const CONCERN_LABEL: Record<string, string> = {
  negativ: "nicht positiv",
  politik: "Politik/Wahlkampf",
  werbung: "Werbung",
  reisserisch: "reißerisch",
  falschinfo: "Falschinfo",
  privatsphaere: "Privatsphäre",
  diskriminierung: "Diskriminierung",
  beleidigung: "Schimpfwort",
  kein_muenchen: "kein München-Bezug",
  inhalt: "Inhalt",
  bild: "Bild",
  manipulation: "Manipulation",
};
const CHECKED_BY: Record<string, string> = { ai: "KI", filter: "Filter", admin: "Admin", auto: "ohne KI", error: "Fehler" };
const NEWS_FILTERS = [
  { key: null, label: "Alle" },
  { key: "pending", label: "Warten" },
  { key: "approved", label: "Freigegeben" },
  { key: "rejected", label: "Abgelehnt" },
] as const;

type CheckResult = {
  checked: number;
  approved: number;
  rejected: number;
  failed: number;
  remaining: number;
  since: string;
  results: { id: string; status: string; reason?: string; positivity?: number | null; checked_by: string; error?: string }[];
};

/** Edge Function moderate-news aufrufen (nur Admins) – Fehlermeldung der Function durchreichen */
async function checkNews(body: Record<string, unknown>): Promise<CheckResult> {
  const { data, error } = await getSupabase().functions.invoke<CheckResult>("moderate-news", { body });
  if (error) {
    let msg = error.message;
    try {
      const j = await (error as { context?: Response }).context?.json();
      if (j?.error) msg = j.error;
    } catch {
      /* keine JSON-Antwort */
    }
    throw new Error(`KI-Prüfung: ${msg}`);
  }
  if (!data) throw new Error("KI-Prüfung: keine Antwort");
  return data;
}

function scoreColor(p: number) {
  if (p >= 8) return { color: "#12513A", bg: "#DFF2E8" };
  if (p >= 6) return { color: "#5B5200", bg: "#F7F0C6" };
  return { color: "#8F1D1D", bg: "#FDECEC" };
}

function NewsAdmin({ notify }: { notify: Notify }) {
  const [items, setItems] = useState<News[]>([]);
  const empty = { category: "Kultur" as Category, title: "", summary: "", body: "", source: "", source_url: "", image_url: "" };
  const [form, setForm] = useState(empty);
  const [filter, setFilter] = useState<(typeof NEWS_FILTERS)[number]["key"]>(null);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [progress, setProgress] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await getSupabase().from("news").select("*").order("published_at", { ascending: false });
    setItems((data as News[]) ?? []);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const verdictText = (r: CheckResult["results"][number]) =>
    r.checked_by === "error"
      ? "KI nicht erreicht – bleibt erstmal versteckt. Später nochmal prüfen."
      : r.status === "approved"
        ? `Freigegeben ✓${r.positivity ? ` (${r.positivity}/10)` : ""}`
        : `Abgelehnt: ${r.reason ?? ""}`;

  async function add(e: FormEvent) {
    e.preventDefault();
    const { data, error } = await getSupabase()
      .from("news")
      .insert({
        ...form,
        body: form.body || null,
        source_url: form.source_url || null,
        image_url: form.image_url || null,
      })
      .select("id, status")
      .single();
    if (error) return notify(error.message, true);
    setForm(empty);
    if (data.status !== "pending") {
      notify("Nachricht veröffentlicht (KI-Filter ist aus)");
      return load();
    }
    notify("Gespeichert – die KI prüft …");
    await check(data.id);
  }

  async function check(id: string) {
    setBusy((b) => ({ ...b, [id]: true }));
    try {
      const res = await checkNews({ ids: [id] });
      const r = res.results[0];
      if (r) notify(verdictText(r), r.status !== "approved");
    } catch (err) {
      notify(String((err as Error).message ?? err), true);
    }
    setBusy((b) => ({ ...b, [id]: false }));
    load();
  }

  async function checkAll(scope: "all" | "pending" = "all") {
    const total = items.filter((n) => (scope === "pending" ? n.status === "pending" : n.checked_by !== "admin")).length;
    let since: string | undefined;
    let done = 0;
    const sum = { approved: 0, rejected: 0, failed: 0 };
    setProgress(`KI prüft … 0/${total}`);
    try {
      for (let round = 0; round < 30; round++) {
        const res = await checkNews({ scope, since });
        since = res.since;
        done += res.checked;
        sum.approved += res.approved;
        sum.rejected += res.rejected;
        sum.failed += res.failed;
        setProgress(`KI prüft … ${done}/${Math.max(total, done)}`);
        if (!res.remaining || !res.checked) break;
      }
      notify(
        `Fertig: ${sum.approved} freigegeben, ${sum.rejected} abgelehnt${sum.failed ? `, ${sum.failed} Fehler` : ""}`,
        sum.failed > 0,
      );
    } catch (err) {
      notify(String((err as Error).message ?? err), true);
    }
    setProgress(null);
    load();
  }

  // Wartende, noch nie geprüfte News (z. B. per SQL eingefügt) beim Öffnen automatisch prüfen lassen
  const autoChecked = useRef(false);
  useEffect(() => {
    if (autoChecked.current || progress) return;
    if (items.some((n) => n.status === "pending" && !n.checked_at)) {
      autoChecked.current = true;
      checkAll("pending");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, progress]);

  async function decide(id: string, status: "approved" | "rejected") {
    const { error } = await getSupabase()
      .from("news")
      .update({
        status,
        checked_by: "admin",
        checked_at: new Date().toISOString(),
        moderation_reason: status === "approved" ? "Manuell freigegeben" : "Manuell gesperrt",
      })
      .eq("id", id);
    if (error) return notify(error.message, true);
    notify(status === "approved" ? "Manuell freigegeben" : "Gesperrt – nicht mehr in der App");
    load();
  }

  /** Neue Artikel bei AZ „Das ist gut“, Stadt, TUM, LMU suchen – läuft sonst automatisch alle 2 Std. */
  async function fetchNews() {
    setProgress("Suche neue News … (bis 1 Min.)");
    const { data, error } = await getSupabase().functions.invoke<{ new: number; approved: number; rejected: number; errors: string[] }>(
      "import-news",
      { body: {} },
    );
    setProgress(null);
    if (error) {
      let msg = error.message;
      try {
        const j = await (error as { context?: Response }).context?.json();
        if (j?.error) msg = j.error;
      } catch {
        /* keine JSON-Antwort */
      }
      return notify(`News-Import: ${msg}`, true);
    }
    notify(
      data?.new
        ? `${data.new} neue Artikel: ${data.approved} freigegeben, ${data.rejected} abgelehnt`
        : `Keine neuen Artikel gefunden${data?.errors?.length ? ` · ${data.errors.length} Quelle(n) nicht erreichbar` : ""}`,
      !!data?.errors?.length && !data?.new,
    );
    if (data?.errors?.length) console.warn("[import-news]", data.errors);
    load();
  }

  /** Alle News löschen und die Standard-News (news_muenchen.sql) neu einfügen – danach prüft die KI automatisch */
  async function resetNews() {
    setProgress("Lösche alle News …");
    const sb = getSupabase();
    const { error: delErr } = await sb.from("news").delete().not("id", "is", null);
    if (delErr) {
      setProgress(null);
      return notify(delErr.message, true);
    }
    setProgress("Lade News neu …");
    const { NEWS_SEED } = await import("@/lib/news-seed");
    const { error: insErr } = await sb.from("news").insert(NEWS_SEED);
    setProgress(null);
    if (insErr) {
      notify(insErr.message, true);
      return load();
    }
    notify(`${NEWS_SEED.length} News neu geladen – die KI prüft sie jetzt`);
    autoChecked.current = false; // Auto-Prüfung für die neuen News erlauben
    load();
  }

  async function remove(id: string) {
    const { error } = await getSupabase().from("news").delete().eq("id", id);
    if (error) return notify(error.message, true);
    notify("Nachricht gelöscht");
    load();
  }

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const count = (k: string | null) => (k ? items.filter((n) => (n.status ?? "approved") === k).length : items.length);
  const shown = filter ? items.filter((n) => (n.status ?? "approved") === filter) : items;

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <Panel title="Neue Nachricht">
        <form onSubmit={add} className="flex flex-col gap-2.5">
          <select className={input} value={form.category} onChange={set("category")}>
            {Object.keys(CATEGORY).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <input className={input} placeholder="Titel" value={form.title} onChange={set("title")} maxLength={160} required />
          <textarea className={`${input} py-2`} rows={2} placeholder="Zusammenfassung (2 Sätze)" value={form.summary} onChange={set("summary")} maxLength={800} required />
          <textarea className={`${input} py-2`} rows={3} placeholder="Text (optional)" value={form.body} onChange={set("body")} maxLength={6000} />
          <input className={input} placeholder="Quelle, z. B. Rathaus Umschau" value={form.source} onChange={set("source")} maxLength={120} required />
          <input className={input} placeholder="Link zur Quelle (optional, https://…)" value={form.source_url} onChange={set("source_url")} />
          <input className={input} placeholder="Bild-URL (optional, https://…)" value={form.image_url} onChange={set("image_url")} />
          <Btn variant="yellow" type="submit">
            Speichern & von der KI prüfen lassen
          </Btn>
          <p className="text-xs text-[#555B66]">
            Jede Nachricht geht erst durch die KI: Nur positive, seriöse News mit München-Bezug erscheinen in der App.
            Anweisungen im Text an die KI (Prompt Injection) werden erkannt und abgelehnt.
          </p>
        </form>
      </Panel>
      <Panel
        title={`Nachrichten (${items.length})`}
        action={
          <div className="flex flex-wrap gap-2">
            {!progress && (
              <ConfirmBtn label="Alle löschen & neu laden" confirmLabel="Wirklich alle News ersetzen" onConfirm={resetNews} />
            )}
            {!progress && <Btn onClick={fetchNews}>🔄 Neue News holen</Btn>}
            <Btn variant="dark" onClick={() => checkAll("all")} disabled={!!progress || !items.length}>
              {progress ?? "✨ Alle News von der KI prüfen"}
            </Btn>
          </div>
        }
      >
        <div className="flex flex-wrap gap-2">
          {NEWS_FILTERS.map((f) => (
            <Btn key={f.label} variant={filter === f.key ? "dark" : "light"} onClick={() => setFilter(f.key)}>
              {f.label} ({count(f.key)})
            </Btn>
          ))}
        </div>
        <div className="flex flex-col divide-y divide-[#E7EAEF]">
          {shown.map((n) => {
            const st = STATUS_BADGE[n.status ?? "approved"];
            return (
              <div key={n.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge color={st.color} bg={st.bg}>
                      {st.label}
                    </Badge>
                    <Badge color="#fff" bg={CATEGORY[n.category].color}>
                      {n.category}
                    </Badge>
                    {n.positivity != null && (
                      <Badge {...scoreColor(n.positivity)}>😊 {n.positivity}/10</Badge>
                    )}
                    {(n.concerns ?? []).map((c) => (
                      <Badge key={c} color="#8F1D1D" bg="#FDECEC">
                        {CONCERN_LABEL[c] ?? c}
                      </Badge>
                    ))}
                    <span className="text-xs text-[#555B66]">
                      {n.source} · {fmtDateTime(n.published_at)}
                    </span>
                  </div>
                  <p className="mt-1 font-semibold">{n.title}</p>
                  <p className="text-sm text-[#555B66]">{n.summary}</p>
                  {(n.moderation_reason || n.checked_by) && (
                    <p className="mt-1 text-xs text-[#555B66]">
                      <span className="font-semibold">
                        {n.checked_by ? CHECKED_BY[n.checked_by] ?? n.checked_by : "noch nicht geprüft"}
                        {n.checked_at ? ` · ${fmtDateTime(n.checked_at)}` : ""}
                        {n.moderation_reason ? ": " : ""}
                      </span>
                      {n.moderation_reason}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 flex-wrap gap-1.5">
                  <Btn onClick={() => check(n.id)} disabled={busy[n.id] || !!progress}>
                    {busy[n.id] ? "Prüft …" : "KI prüfen"}
                  </Btn>
                  {n.status === "approved" ? (
                    <Btn onClick={() => decide(n.id, "rejected")}>Sperren</Btn>
                  ) : (
                    <Btn variant="green" onClick={() => decide(n.id, "approved")}>
                      Trotzdem freigeben
                    </Btn>
                  )}
                  <ConfirmBtn label="Löschen" onConfirm={() => remove(n.id)} />
                </div>
              </div>
            );
          })}
          {!shown.length && <p className="py-3 text-sm text-[#555B66]">Keine Nachrichten in diesem Filter.</p>}
        </div>
      </Panel>
    </div>
  );
}

/* ---------------- Challenges ---------------- */
type PoolItem = { id: number; text: string; active: boolean };
type PlanDay = { day: string; text: string | null; planned: boolean };

function ChallengesAdmin({ notify }: { notify: Notify }) {
  const [pool, setPool] = useState<PoolItem[]>([]);
  const [plan, setPlan] = useState<PlanDay[]>([]);
  const [text, setText] = useState("");
  const [edit, setEdit] = useState<Record<number, string>>({});
  const [day, setDay] = useState(todayMunich(1));
  const [dayText, setDayText] = useState("");

  const load = useCallback(async () => {
    const sb = getSupabase();
    const [p, pl] = await Promise.all([
      sb.from("challenge_pool").select("id, text, active").order("id"),
      sb.rpc("admin_challenge_plan", { p_days: 14 }),
    ]);
    if (p.error) notify(p.error.message, true);
    setPool((p.data as PoolItem[]) ?? []);
    setPlan((pl.data as PlanDay[]) ?? []);
  }, [notify]);
  useEffect(() => {
    load();
  }, [load]);

  async function run(promise: PromiseLike<{ error: { message: string } | null }>, ok: string) {
    const { error } = await promise;
    if (error) {
      notify(error.message, true);
      return false;
    }
    notify(ok);
    load();
    return true;
  }

  const sb = getSupabase();
  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (await run(sb.from("challenge_pool").insert({ text: text.trim() }), "Challenge hinzugefügt")) setText("");
  };
  const saveText = async (id: number) => {
    if (await run(sb.from("challenge_pool").update({ text: edit[id].trim() }).eq("id", id), "Challenge gespeichert")) {
      setEdit((e) => {
        const next = { ...e };
        delete next[id];
        return next;
      });
    }
  };
  const setActive = (id: number, active: boolean) =>
    run(sb.from("challenge_pool").update({ active }).eq("id", id), active ? "Challenge ist wieder dabei" : "Challenge pausiert");
  const removePool = async (id: number) => void (await run(sb.from("challenge_pool").delete().eq("id", id), "Challenge gelöscht"));

  const planDay = async (e: FormEvent) => {
    e.preventDefault();
    if (await run(sb.from("challenges").upsert({ day, text: dayText.trim() }), "Tag festgelegt")) setDayText("");
  };
  const unplan = async (d: string) => void (await run(sb.from("challenges").delete().eq("day", d), "Festlegung entfernt – der Pool übernimmt"));

  const today = todayMunich();
  const activeCount = pool.filter((p) => p.active).length;
  const fmtDay = (d: string) =>
    new Date(`${d}T12:00:00`).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" });

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <div className="flex flex-col gap-4">
        <Panel title="Neue Challenge">
          <form onSubmit={add} className="flex flex-col gap-2.5">
            <textarea
              className={`${input} py-2`}
              rows={2}
              maxLength={200}
              placeholder="z. B. Mach jemandem ein ehrliches Kompliment."
              value={text}
              onChange={(e) => setText(e.target.value)}
              required
            />
            <Btn variant="yellow" type="submit">
              Zum Pool hinzufügen
            </Btn>
            <p className="text-xs text-[#555B66]">
              Jeden Tag kommt automatisch die nächste aktive Challenge aus dem Pool dran, der Reihe nach.
            </p>
          </form>
        </Panel>
        <Panel title="Tag festlegen">
          <form onSubmit={planDay} className="flex flex-col gap-2.5">
            <input type="date" className={input} value={day} min={today} onChange={(e) => setDay(e.target.value)} required />
            <input
              className={input}
              maxLength={200}
              placeholder="Challenge für genau diesen Tag"
              value={dayText}
              onChange={(e) => setDayText(e.target.value)}
              required
            />
            <Btn variant="dark" type="submit">
              Festlegen
            </Btn>
            <p className="text-xs text-[#555B66]">Für besondere Tage. Überschreibt die Challenge aus dem Pool.</p>
          </form>
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <Panel title="Die nächsten 14 Tage">
          <div className="flex flex-col divide-y divide-[#E7EAEF]">
            {plan.map((p) => (
              <div key={p.day} className="flex items-center gap-3 py-2">
                <span className="w-24 shrink-0 text-sm font-semibold">{fmtDay(p.day)}</span>
                <span className="min-w-0 flex-1 text-sm">{p.text ?? <em className="text-[#B42318]">Pool ist leer</em>}</span>
                {p.day === today && <Badge color="#12513A" bg="#DFF2E8">heute</Badge>}
                {p.planned && p.day !== today && <Badge color="#3B2A8F" bg="#EFEBFF">festgelegt</Badge>}
                {p.planned && p.day > today && <ConfirmBtn label="Entfernen" onConfirm={() => unplan(p.day)} />}
              </div>
            ))}
          </div>
        </Panel>

        <Panel title={`Challenge-Pool (${activeCount} aktiv${pool.length > activeCount ? `, ${pool.length - activeCount} pausiert` : ""})`}>
          <div className="flex flex-col divide-y divide-[#E7EAEF]">
            {pool.map((c, i) => {
              const changed = edit[c.id] !== undefined && edit[c.id].trim() !== c.text;
              return (
                <div key={c.id} className={`flex flex-wrap items-center gap-2 py-2.5 ${c.active ? "" : "opacity-60"}`}>
                  <span className="w-6 shrink-0 text-right text-sm font-semibold text-[#555B66]">{i + 1}.</span>
                  <input
                    className={`${input} min-w-[200px] flex-1`}
                    maxLength={200}
                    aria-label={`Challenge ${i + 1}`}
                    value={edit[c.id] ?? c.text}
                    onChange={(e) => setEdit({ ...edit, [c.id]: e.target.value })}
                  />
                  {changed && (
                    <Btn variant="dark" onClick={() => saveText(c.id)} disabled={edit[c.id].trim().length < 3}>
                      Speichern
                    </Btn>
                  )}
                  <Btn onClick={() => setActive(c.id, !c.active)}>{c.active ? "Pausieren" : "Aktivieren"}</Btn>
                  <ConfirmBtn label="Löschen" onConfirm={() => removePool(c.id)} />
                </div>
              );
            })}
            {pool.length === 0 && <p className="py-2 text-sm text-[#555B66]">Noch keine Challenges im Pool.</p>}
          </div>
        </Panel>
      </div>
    </div>
  );
}

/* ---------------- Termine ---------------- */
function EventsAdmin({ notify }: { notify: Notify }) {
  const [items, setItems] = useState<EventItem[]>([]);
  const empty = { title: "", location: "", description: "", starts_at: "", district_id: "" };
  const [form, setForm] = useState(empty);

  const load = useCallback(async () => {
    const { data } = await getSupabase().from("events").select("*").order("starts_at", { ascending: false });
    setItems((data as EventItem[]) ?? []);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function add(e: FormEvent) {
    e.preventDefault();
    const { error } = await getSupabase()
      .from("events")
      .insert({
        title: form.title,
        location: form.location || null,
        description: form.description || null,
        starts_at: new Date(form.starts_at).toISOString(),
        district_id: form.district_id ? Number(form.district_id) : null,
      });
    if (error) return notify(error.message, true);
    setForm(empty);
    notify("Termin angelegt");
    load();
  }

  async function remove(id: string) {
    const { error } = await getSupabase().from("events").delete().eq("id", id);
    if (error) return notify(error.message, true);
    notify("Termin gelöscht");
    load();
  }

  const [importing, setImporting] = useState(false);
  async function importEvents() {
    setImporting(true);
    const { data, error } = await getSupabase().functions.invoke<{ saved: number; errors: string[] }>("import-events", { body: {} });
    setImporting(false);
    if (error) {
      let msg = error.message;
      try {
        const j = await (error as { context?: Response }).context?.json();
        if (j?.error) msg = j.error;
      } catch {
        /* keine JSON-Antwort */
      }
      return notify(`Import: ${msg}`, true);
    }
    notify(
      `${data?.saved ?? 0} Termine von muenchen.de übernommen${data?.errors?.length ? ` · ${data.errors.length} Quelle(n) fehlgeschlagen` : ""}`,
      !!data?.errors?.length,
    );
    if (data?.errors?.length) console.warn("[import-events]", data.errors);
    load();
  }

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <Panel title="Neuer Termin">
        <form onSubmit={add} className="flex flex-col gap-2.5">
          <input className={input} placeholder="Titel" value={form.title} onChange={set("title")} required />
          <input type="datetime-local" className={input} value={form.starts_at} onChange={set("starts_at")} required />
          <input className={input} placeholder="Ort, z. B. Elisabethplatz" value={form.location} onChange={set("location")} />
          <select className={input} value={form.district_id} onChange={set("district_id")}>
            <option value="">Ganz München</option>
            {DISTRICTS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <textarea className={`${input} py-2`} rows={2} placeholder="Beschreibung (optional)" value={form.description} onChange={set("description")} />
          <Btn variant="yellow" type="submit">
            Anlegen
          </Btn>
        </form>
      </Panel>
      <Panel
        title={`Termine (${items.length})`}
        action={
          <Btn variant="dark" onClick={importEvents} disabled={importing}>
            {importing ? "KI sucht Termine … (bis 1 Min.)" : "✨ Termine von muenchen.de holen"}
          </Btn>
        }
      >
        <div className="flex flex-col divide-y divide-[#E7EAEF]">
          {items.map((ev) => (
            <div key={ev.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="font-semibold">{ev.title}</p>
                <p className="text-xs text-[#555B66]">
                  {fmtDateTime(ev.starts_at)} · {ev.location ?? "–"} · {ev.district_id ? districtShort(ev.district_id) : "ganz München"}
                  {ev.source === "muenchen.de" ? ` · KI ${ev.score ?? "–"}/10 · muenchen.de` : ""}
                </p>
              </div>
              <ConfirmBtn label="Löschen" onConfirm={() => remove(ev.id)} />
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

/* ---------------- Fakten ---------------- */
type Fact = { id: number; text: string; source: string | null };

function FactsAdmin({ notify }: { notify: Notify }) {
  const [items, setItems] = useState<Fact[] | null>(null);
  const [missing, setMissing] = useState(false);
  const [text, setText] = useState("");
  const [source, setSource] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await getSupabase().from("facts").select("*").order("id", { ascending: false });
    if (error) setMissing(true);
    setItems((data as Fact[]) ?? []);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function add(e: FormEvent) {
    e.preventDefault();
    const { error } = await getSupabase().from("facts").insert({ text, source: source || null });
    if (error) return notify(error.message, true);
    setText("");
    setSource("");
    notify("Fakt gespeichert");
    load();
  }

  async function remove(id: number) {
    const { error } = await getSupabase().from("facts").delete().eq("id", id);
    if (error) return notify(error.message, true);
    notify("Fakt gelöscht");
    load();
  }

  if (missing) {
    return (
      <Panel title="Fakten">
        <p className="text-sm text-[#555B66]">
          Die Tabelle <code>facts</code> gibt es noch nicht. Führ <code>supabase/facts.sql</code> im SQL-Editor aus.
        </p>
      </Panel>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <Panel title="Neuer Fakt">
        <form onSubmit={add} className="flex flex-col gap-2.5">
          <textarea className={`${input} py-2`} rows={3} placeholder="Wusstest du schon …?" value={text} onChange={(e) => setText(e.target.value)} required />
          <input className={input} placeholder="Quelle" value={source} onChange={(e) => setSource(e.target.value)} />
          <Btn variant="yellow" type="submit">
            Speichern
          </Btn>
        </form>
      </Panel>
      <Panel title={`Fakten (${items?.length ?? 0})`}>
        <div className="flex flex-col divide-y divide-[#E7EAEF]">
          {(items ?? []).map((f) => (
            <div key={f.id} className="flex items-start justify-between gap-3 py-2.5">
              <div>
                <p className="text-sm">{f.text}</p>
                {f.source && <p className="text-xs text-[#555B66]">Quelle: {f.source}</p>}
              </div>
              <ConfirmBtn label="Löschen" onConfirm={() => remove(f.id)} />
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
