"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { DISTRICTS, districtShort } from "@/lib/districts";
import { getSupabase } from "@/lib/supabase/client";
import { CATEGORY } from "@/lib/theme";
import type { Category, EventItem, News } from "@/lib/types";
import { todayMunich } from "@/lib/utils";
import { Badge, Btn, ConfirmBtn, Panel, fmtDateTime, input } from "./ui";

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
function NewsAdmin({ notify }: { notify: Notify }) {
  const [items, setItems] = useState<News[]>([]);
  const empty = { category: "Kultur" as Category, title: "", summary: "", body: "", source: "", source_url: "", image_url: "" };
  const [form, setForm] = useState(empty);

  const load = useCallback(async () => {
    const { data } = await getSupabase().from("news").select("*").order("published_at", { ascending: false });
    setItems((data as News[]) ?? []);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function add(e: FormEvent) {
    e.preventDefault();
    const { error } = await getSupabase()
      .from("news")
      .insert({
        ...form,
        body: form.body || null,
        source_url: form.source_url || null,
        image_url: form.image_url || null,
      });
    if (error) return notify(error.message, true);
    setForm(empty);
    notify("Nachricht veröffentlicht");
    load();
  }

  async function remove(id: string) {
    const { error } = await getSupabase().from("news").delete().eq("id", id);
    if (error) return notify(error.message, true);
    notify("Nachricht gelöscht");
    load();
  }

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <Panel title="Neue Nachricht">
        <form onSubmit={add} className="flex flex-col gap-2.5">
          <select className={input} value={form.category} onChange={set("category")}>
            {Object.keys(CATEGORY).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <input className={input} placeholder="Titel" value={form.title} onChange={set("title")} required />
          <textarea className={`${input} py-2`} rows={2} placeholder="Zusammenfassung (2 Sätze)" value={form.summary} onChange={set("summary")} required />
          <textarea className={`${input} py-2`} rows={3} placeholder="Text (optional)" value={form.body} onChange={set("body")} />
          <input className={input} placeholder="Quelle, z. B. Rathaus Umschau" value={form.source} onChange={set("source")} required />
          <input className={input} placeholder="Link zur Quelle (optional)" value={form.source_url} onChange={set("source_url")} />
          <input className={input} placeholder="Bild-URL (optional)" value={form.image_url} onChange={set("image_url")} />
          <Btn variant="yellow" type="submit">
            Veröffentlichen
          </Btn>
        </form>
      </Panel>
      <Panel title={`Nachrichten (${items.length})`}>
        <div className="flex flex-col divide-y divide-[#E7EAEF]">
          {items.map((n) => (
            <div key={n.id} className="flex items-start justify-between gap-3 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Badge color="#fff" bg={CATEGORY[n.category].color}>
                    {n.category}
                  </Badge>
                  <span className="text-xs text-[#555B66]">
                    {n.source} · {fmtDateTime(n.published_at)}
                  </span>
                </div>
                <p className="mt-1 font-semibold">{n.title}</p>
                <p className="text-sm text-[#555B66]">{n.summary}</p>
              </div>
              <ConfirmBtn label="Löschen" onConfirm={() => remove(n.id)} />
            </div>
          ))}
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
      <Panel title={`Termine (${items.length})`}>
        <div className="flex flex-col divide-y divide-[#E7EAEF]">
          {items.map((ev) => (
            <div key={ev.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="font-semibold">{ev.title}</p>
                <p className="text-xs text-[#555B66]">
                  {fmtDateTime(ev.starts_at)} · {ev.location ?? "–"} · {ev.district_id ? districtShort(ev.district_id) : "ganz München"}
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
