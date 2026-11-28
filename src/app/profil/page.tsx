"use client";

import { useEffect, useState } from "react";
import { Flame, Gift, LogOut, Star, Trophy } from "lucide-react";
import { RequireAuth } from "@/components/require-auth";
import { useAuth } from "@/components/auth-provider";
import { Button, Card, inputClass } from "@/components/ui";
import { getSupabase } from "@/lib/supabase/client";
import type { FeedPost, Reward } from "@/lib/types";
import { effectiveStreak, imageUrl } from "@/lib/utils";
import { useDistricts } from "@/lib/use-districts";

export default function ProfilPage() {
  return (
    <RequireAuth>
      <Profil />
    </RequireAuth>
  );
}

function Profil() {
  const { session, profile, refreshProfile, signOut } = useAuth();
  const districts = useDistricts();
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [myPosts, setMyPosts] = useState<FeedPost[]>([]);
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabase();
    supabase
      .from("rewards")
      .select("*")
      .order("cost_points")
      .then(({ data }) => setRewards((data as Reward[]) ?? []));
    supabase
      .from("feed_posts")
      .select("*")
      .eq("user_id", session!.user.id)
      .order("created_at", { ascending: false })
      .limit(30)
      .then(({ data }) => setMyPosts((data as FeedPost[]) ?? []));
  }, [session]);

  async function changeDistrict(id: string) {
    await getSupabase().from("profiles").update({ district_id: Number(id) }).eq("id", session!.user.id);
    refreshProfile();
  }

  async function redeem(r: Reward) {
    setMsg(null);
    const { data, error } = await getSupabase().rpc("redeem_reward", { p_reward_id: r.id });
    if (error) return setMsg(error.message);
    setCodes((c) => ({ ...c, [r.id]: data as string }));
    refreshProfile();
  }

  if (!profile) return null;
  const streak = effectiveStreak(profile.streak, profile.last_post_date);

  return (
    <div className="space-y-5 pt-2">
      <div>
        <h1 className="font-display text-2xl font-semibold">@{profile.username}</h1>
        <select
          className={`${inputClass} mt-3`}
          value={profile.district_id ?? ""}
          onChange={(e) => changeDistrict(e.target.value)}
        >
          {districts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <Card className="p-3">
          <Flame className="mx-auto size-6 text-orange-500" />
          <p className="text-2xl font-bold">{streak}</p>
          <p className="text-xs text-stone-500">Streak</p>
        </Card>
        <Card className="p-3">
          <Trophy className="mx-auto size-6 text-amber-500" />
          <p className="text-2xl font-bold">{profile.longest_streak}</p>
          <p className="text-xs text-stone-500">Rekord</p>
        </Card>
        <Card className="p-3">
          <Star className="mx-auto size-6 text-sky-600" />
          <p className="text-2xl font-bold">{profile.points}</p>
          <p className="text-xs text-stone-500">Punkte</p>
        </Card>
      </div>

      <section className="space-y-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <Gift className="size-5 text-rose-500" /> Punkte einlösen
        </h2>
        {msg && <p className="text-sm text-rose-600">{msg}</p>}
        {rewards.map((r) => (
          <Card key={r.id} className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold">{r.title}</p>
              <p className="text-xs text-stone-500">{r.partner}</p>
              {codes[r.id] && (
                <p className="mt-1 font-mono text-sm font-bold text-sky-700">Code: {codes[r.id]}</p>
              )}
            </div>
            <Button
              variant={profile.points >= r.cost_points ? "primary" : "ghost"}
              disabled={profile.points < r.cost_points}
              onClick={() => redeem(r)}
              className="shrink-0 px-4 py-2"
            >
              {r.cost_points} <Star className="size-3.5" />
            </Button>
          </Card>
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">Deine Momente</h2>
        <div className="grid grid-cols-3 gap-1.5">
          {myPosts.map((p) => (
            <div key={p.id} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl(p.image_path)}
                alt={p.caption ?? ""}
                className={`aspect-square w-full rounded-xl object-cover ${p.status === "rejected" ? "opacity-40" : ""}`}
              />
              {p.status !== "approved" && (
                <span className="absolute bottom-1 left-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] text-white">
                  {p.status === "pending" ? "Prüfung" : "abgelehnt"}
                </span>
              )}
            </div>
          ))}
        </div>
        {myPosts.length === 0 && <p className="text-sm text-stone-500">Noch keine Momente.</p>}
      </section>

      <Button variant="ghost" onClick={signOut} className="w-full">
        <LogOut className="size-4" /> Ausloggen
      </Button>
    </div>
  );
}
