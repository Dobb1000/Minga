"use client";

import { useCallback, useEffect, useState } from "react";
import { districtShort } from "@/lib/districts";
import { getSupabase } from "@/lib/supabase/client";
import { useAuth } from "../auth-provider";
import { Avatar } from "../avatar";
import { Badge, Btn, ConfirmBtn, Panel, fmtDateTime, input } from "./ui";

type User = {
  id: string;
  email: string | null;
  name: string | null;
  district_id: number | null;
  avatar_path: string | null;
  is_admin: boolean;
  created_at: string;
  last_sign_in_at: string | null;
  provider: string;
  moments: number;
  challenges: number;
};

export function AdminUsers({ notify }: { notify: (text: string, error?: boolean) => void }) {
  const { session } = useAuth();
  const [users, setUsers] = useState<User[] | null>(null);
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await getSupabase().rpc("admin_users");
    if (error) notify(error.message, true);
    setUsers((data as User[]) ?? []);
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleAdmin(u: User) {
    const { error } = await getSupabase().rpc("admin_set_admin", { p_id: u.id, p_admin: !u.is_admin });
    if (error) return notify(error.message, true);
    notify(u.is_admin ? "Admin-Rechte entzogen" : "Ist jetzt Admin");
    load();
  }

  async function remove(u: User) {
    const supabase = getSupabase();
    if (u.avatar_path) await supabase.storage.from("avatars").remove([u.avatar_path]);
    const { error } = await supabase.rpc("admin_delete_user", { p_id: u.id });
    if (error) return notify(error.message, true);
    setUsers((list) => list?.filter((x) => x.id !== u.id) ?? null);
    notify("Konto gelöscht (Momente bleiben anonym)");
  }

  const term = q.trim().toLowerCase();
  const visible = (users ?? []).filter(
    (u) => !term || (u.name ?? "").toLowerCase().includes(term) || (u.email ?? "").toLowerCase().includes(term),
  );

  return (
    <Panel
      title={`Nutzer${users ? ` (${visible.length})` : ""}`}
      action={
        <div className="flex gap-2">
          <input className={`${input} w-64`} placeholder="Suchen: Name oder E-Mail" value={q} onChange={(e) => setQ(e.target.value)} />
          <Btn onClick={load}>Neu laden</Btn>
        </div>
      }
    >
      {!users ? (
        <div className="h-32 animate-pulse rounded-2xl bg-[#F3F5F8]" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="label-caps border-b border-[#E7EAEF] text-[#555B66]">
                <th className="py-2 pr-3">Nutzer</th>
                <th className="py-2 pr-3">Viertel</th>
                <th className="py-2 pr-3">Login</th>
                <th className="py-2 pr-3 text-right">Momente</th>
                <th className="py-2 pr-3 text-right">Challenges</th>
                <th className="py-2 pr-3">Dabei seit</th>
                <th className="py-2 pr-3">Zuletzt aktiv</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAEF]">
              {visible.map((u) => {
                const me = u.id === session?.user.id;
                return (
                  <tr key={u.id} className="align-middle">
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={u.name} path={u.avatar_path} size={34} border={0} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-semibold">
                            {u.name || "–"}
                            {u.is_admin && <Badge color="#5B3FD1" bg="#EFEBFF">Admin</Badge>}
                            {me && <Badge>Du</Badge>}
                          </div>
                          <div className="truncate text-xs text-[#555B66]">{u.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-3">{u.district_id ? districtShort(u.district_id) : "–"}</td>
                    <td className="py-3 pr-3 capitalize">{u.provider}</td>
                    <td className="py-3 pr-3 text-right font-semibold">{u.moments}</td>
                    <td className="py-3 pr-3 text-right font-semibold">{u.challenges}</td>
                    <td className="py-3 pr-3 text-[#555B66]">{fmtDateTime(u.created_at)}</td>
                    <td className="py-3 pr-3 text-[#555B66]">{fmtDateTime(u.last_sign_in_at)}</td>
                    <td className="py-3 text-right">
                      {!me && (
                        <div className="flex justify-end gap-1.5">
                          <Btn onClick={() => toggleAdmin(u)}>{u.is_admin ? "Admin entziehen" : "Zum Admin"}</Btn>
                          <ConfirmBtn label="Löschen" confirmLabel="Konto löschen" onConfirm={() => remove(u)} />
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
