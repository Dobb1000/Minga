"use client";

import { useCallback, useEffect, useState } from "react";
import { districtShort } from "@/lib/districts";
import { getSupabase } from "@/lib/supabase/client";
import { imageUrl } from "@/lib/utils";
import { AuthorAvatar } from "../author";
import { Badge, Btn, ConfirmBtn, Panel, STATUS_BADGE, fmtDateTime, input } from "./ui";

type Row = {
  id: string;
  text: string;
  author_name: string | null;
  author_avatar: string | null;
  image_path: string | null;
  status: "approved" | "pending" | "rejected";
  moderation_reason: string | null;
  hearts: number;
  created_at: string;
  district_id: number | null;
  user_email: string | null;
};

const FILTERS = [
  { key: null, label: "Alle" },
  { key: "pending", label: "Warten" },
  { key: "approved", label: "Freigegeben" },
  { key: "rejected", label: "Abgelehnt" },
] as const;

export function AdminMoments({ notify }: { notify: (text: string, error?: boolean) => void }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await getSupabase().rpc("admin_moments", { p_status: filter });
    if (error) notify(error.message, true);
    setRows((data as Row[]) ?? []);
  }, [filter, notify]);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(id: string, status: "approved" | "rejected") {
    const { error } = await getSupabase().rpc("admin_set_moment_status", { p_id: id, p_status: status });
    if (error) return notify(error.message, true);
    notify(status === "approved" ? "Freigegeben" : "Abgelehnt");
    load();
  }

  async function remove(id: string) {
    const supabase = getSupabase();
    const { data: img, error } = await supabase.rpc("admin_delete_moment", { p_id: id });
    if (error) return notify(error.message, true);
    if (img) await supabase.storage.from("posts").remove([img as string]);
    setRows((r) => r?.filter((x) => x.id !== id) ?? null);
    notify("Moment gelöscht");
  }

  const term = q.trim().toLowerCase();
  const visible = (rows ?? []).filter(
    (r) =>
      !term ||
      r.text.toLowerCase().includes(term) ||
      (r.author_name ?? "").toLowerCase().includes(term) ||
      (r.user_email ?? "").toLowerCase().includes(term),
  );

  return (
    <Panel
      title={`Momente${rows ? ` (${visible.length})` : ""}`}
      action={
        <div className="flex flex-wrap items-center gap-2">
          <input className={`${input} w-56`} placeholder="Suchen: Text, Name, E-Mail" value={q} onChange={(e) => setQ(e.target.value)} />
          {FILTERS.map((f) => (
            <Btn key={f.label} variant={filter === f.key ? "dark" : "light"} onClick={() => setFilter(f.key)}>
              {f.label}
            </Btn>
          ))}
          <Btn onClick={load}>Neu laden</Btn>
        </div>
      }
    >
      {!rows ? (
        <div className="h-32 animate-pulse rounded-2xl bg-[#F3F5F8]" />
      ) : visible.length === 0 ? (
        <p className="text-sm text-[#555B66]">Keine Momente gefunden.</p>
      ) : (
        <div className="flex flex-col divide-y divide-[#E7EAEF]">
          {visible.map((m) => {
            const b = STATUS_BADGE[m.status];
            return (
              <div key={m.id} className="flex gap-4 py-3.5">
                {m.image_path ? (
                  <a href={imageUrl(m.image_path)} target="_blank" rel="noreferrer" className="shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imageUrl(m.image_path)} alt="" className="size-20 rounded-xl object-cover" />
                  </a>
                ) : (
                  <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-[#F7D9E4] text-xs font-semibold text-[#8A1C47]">
                    kein Foto
                  </div>
                )}
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <p className="text-[15px] leading-snug">{m.text}</p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#555B66]">
                    <AuthorAvatar name={m.author_name} avatar={m.author_avatar} size={20} />
                    <span className="font-semibold text-[#15161A]">{m.author_name ?? "anonym"}</span>
                    {m.user_email && <span>({m.user_email})</span>}
                    <span>· {districtShort(m.district_id)}</span>
                    <span>· {fmtDateTime(m.created_at)}</span>
                    <span>· ♥ {m.hearts}</span>
                    <Badge color={b.color} bg={b.bg}>
                      {b.label}
                    </Badge>
                  </div>
                  {m.moderation_reason && <p className="text-xs text-[#8F1D1D]">KI: {m.moderation_reason}</p>}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  {m.status !== "approved" && (
                    <Btn variant="green" onClick={() => setStatus(m.id, "approved")}>
                      Freigeben
                    </Btn>
                  )}
                  {m.status === "approved" && <Btn onClick={() => setStatus(m.id, "rejected")}>Verstecken</Btn>}
                  <ConfirmBtn label="Löschen" confirmLabel="Endgültig löschen" onConfirm={() => remove(m.id)} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
}
