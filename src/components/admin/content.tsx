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
type Challenge = { day: string; text: string };

function ChallengesAdmin({ notify }: { notify: Notify }) {
  const [items, setItems] = useState<Challenge[]>([]);
  const [day, setDay] = useState(todayMunich(1));
  const [text, setText] = useState("");
  const [edit, setEdit] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const { data } = await getSupabase().from("challenges").select("*").order("day", { ascending: false });
    setItems((data as Challenge[]) ?? []);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function save(d: string, t: string) {
    const { error } = await getSupabase().from("challenges").upsert({ day: d, text: t });
    if (error) return notify(error.message, true);
    notify("Challenge gespeichert");
    setEdit((e) => {
      const n = { ...e };
      delete n[d];
      return n;
    });
    load();
  }

  async function remove(d: string) {
    const { error } = await getSupabase().from("challenges").delete().eq("day", d);
    if (error) return notify(error.message, true);
    notify("Challenge gelöscht");
    load();
  }

  const today = todayMunich();

  return (
    <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
      <Panel title="Challenge planen">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save(day, text.trim()).then(() => setText(""));
          }}
          className="flex flex-col gap-2.5"
        >
          <input type="date" className={input} value={day} onChange={(e) => setDay(e.target.value)} required />
          <input className={input} placeholder="z. B. Sag einem Busfahrer „Servus“." value={text} onChange={(e) => setText(e.target.value)} required />
          <Btn variant="yellow" type="submit">
            Speichern
          </Btn>
          <p className="text-xs text-[#555B66]">Gibt es für ein Datum schon eine Challenge, wird sie ersetzt.</p>
        </form>
      </Panel>
      <Panel title={`Challenges (${items.length})`}>
        <div className="flex flex-col divide-y divide-[#E7EAEF]">
          {items.map((c) => (
            <div key={c.day} className="flex items-center gap-3 py-2.5">
              <span className="w-28 shrink-0 text-sm font-semibold">
                {new Date(c.day).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" })}
                {c.day === today && (
                  <span className="ml-1.5">
                    <Badge color="#12513A" bg="#DFF2E8">heute</Badge>
                  </span>
                )}
              </span>
              <input
                className={`${input} flex-1`}
                value={edit[c.day] ?? c.text}
                onChange={(e) => setEdit({ ...edit, [c.day]: e.target.value })}
              />
              {edit[c.day] !== undefined && edit[c.day] !== c.text && (
                <Btn variant="dark" onClick={() => save(c.day, edit[c.day].trim())}>
                  Speichern
                </Btn>
              )}
              <ConfirmBtn label="Löschen" onConfirm={() => remove(c.day)} />
            </div>
          ))}
        </div>
      </Panel>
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
