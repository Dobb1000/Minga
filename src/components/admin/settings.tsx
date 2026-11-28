"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";
import { Switch } from "../switch";
import { ConfirmBtn, Panel } from "./ui";

export function AdminSettings({ notify }: { notify: (text: string, error?: boolean) => void }) {
  const [moderation, setModeration] = useState<boolean | null>(null);

  useEffect(() => {
    getSupabase()
      .from("app_settings")
      .select("moderation_enabled")
      .maybeSingle()
      .then(({ data }) => setModeration(data?.moderation_enabled ?? false));
  }, []);

  async function toggle(v: boolean) {
    setModeration(v);
    const { error } = await getSupabase().from("app_settings").update({ moderation_enabled: v }).eq("id", true);
    if (error) {
      setModeration(!v);
      return notify(error.message, true);
    }
    notify(v ? "KI-Filter an" : "KI-Filter aus – neue Momente und News werden sofort freigegeben");
  }

  async function reset() {
    const { error } = await getSupabase().rpc("admin_reset_activity");
    if (error) return notify(error.message, true);
    notify("Alle Momente und Challenge-Teilnahmen gelöscht");
  }

  return (
    <div className="flex flex-col gap-4">
      <Panel title="KI-Filter">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-semibold">Momente und News vor dem Veröffentlichen von der KI prüfen</p>
            <p className="text-sm text-[#555B66]">
              Aus: Neues erscheint sofort. An: <code>moderate-post</code> prüft jeden Moment, <code>moderate-news</code> jede Nachricht (positiv, seriös, keine Prompt Injection).
            </p>
          </div>
          {moderation !== null && <Switch label="KI-Filter" checked={moderation} onChange={toggle} />}
        </div>
      </Panel>
      <Panel title="Gefahrenzone">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-semibold">Aktivität zurücksetzen</p>
            <p className="text-sm text-[#555B66]">
              Löscht alle Momente und Challenge-Teilnahmen (z. B. vor dem Pitch). Konten, Nachrichten und Challenges bleiben.
              Fotos im Storage bleiben liegen.
            </p>
          </div>
          <ConfirmBtn label="Zurücksetzen" confirmLabel="Wirklich alles löschen" variant="danger" onConfirm={reset} />
        </div>
      </Panel>
    </div>
  );
}
