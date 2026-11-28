"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Camera, Sparkles } from "lucide-react";
import { RequireAuth } from "@/components/require-auth";
import { useAuth } from "@/components/auth-provider";
import { PostCard } from "@/components/post-card";
import { Card, Spinner } from "@/components/ui";
import { getSupabase } from "@/lib/supabase/client";
import type { Fact, FeedPost } from "@/lib/types";
import { todayMunich } from "@/lib/utils";

type Scope = "viertel" | "muenchen";

export default function FeedPage() {
  return (
    <RequireAuth>
      <Feed />
    </RequireAuth>
  );
}

function Feed() {
  const { session, profile } = useAuth();
  const [scope, setScope] = useState<Scope>("viertel");
  const [myToday, setMyToday] = useState<FeedPost | null>(null);
  const [highlight, setHighlight] = useState<FeedPost | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [fact, setFact] = useState<Fact | null>(null);
  const [loading, setLoading] = useState(true);

  const districtId = profile?.district_id ?? null;
  const userId = session!.user.id;

  const load = useCallback(async () => {
    const supabase = getSupabase();
    setLoading(true);
    const filterDistrict = scope === "viertel" && districtId !== null;

    // 1) Eigener Moment von heute → ganz vorne
    const mine = supabase
      .from("feed_posts")
      .select("*")
      .eq("user_id", userId)
      .eq("post_date", todayMunich())
      .neq("status", "rejected")
      .maybeSingle();

    // 2) Feed
    let feedQuery = supabase
      .from("feed_posts")
      .select("*")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(50);
    if (filterDistrict) feedQuery = feedQuery.eq("district_id", districtId);

    // 3) Foto des Tages (gestern) im eigenen Viertel
    const hl = districtId
      ? supabase
          .from("daily_highlights")
          .select("post_id")
          .eq("district_id", districtId)
          .eq("day", todayMunich(-1))
          .maybeSingle()
      : Promise.resolve({ data: null });

    // 4) Ein Open-Data-Fakt
    let factQuery = supabase.from("facts").select("*").limit(20);
    if (districtId) factQuery = factQuery.or(`district_id.eq.${districtId},district_id.is.null`);

    const [mineRes, feedRes, hlRes, factRes] = await Promise.all([mine, feedQuery, hl, factQuery]);

    const minePost = (mineRes.data as FeedPost | null) ?? null;
    setMyToday(minePost);

    const hlId = (hlRes.data as { post_id: string } | null)?.post_id;
    if (hlId) {
      const { data } = await supabase.from("feed_posts").select("*").eq("id", hlId).maybeSingle();
      setHighlight((data as FeedPost | null) ?? null);
    } else setHighlight(null);

    const feed = ((feedRes.data as FeedPost[]) ?? []).filter((p) => p.id !== minePost?.id && p.id !== hlId);
    setPosts(feed);

    const facts = (factRes.data as Fact[]) ?? [];
    setFact(facts.length ? facts[Math.floor(Math.random() * facts.length)] : null);
    setLoading(false);
  }, [scope, districtId, userId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      {/* Dein Moment heute */}
      {myToday ? (
        <PostCard post={myToday} highlight="Dein Moment heute" />
      ) : (
        !loading && (
          <Link href="/post">
            <Card className="flex items-center gap-4 bg-gradient-to-br from-sky-50 to-white">
              <div className="rounded-2xl bg-sky-600 p-3 text-white">
                <Camera className="size-6" />
              </div>
              <div>
                <p className="font-semibold">Was war heute schön?</p>
                <p className="text-sm text-stone-500">Halte deinen Glücksmoment fest und halte deine Streak.</p>
              </div>
            </Card>
          </Link>
        )
      )}

      {/* Scope-Toggle */}
      <div className="flex rounded-full bg-stone-100 p-1 text-sm font-medium">
        {(["viertel", "muenchen"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setScope(s)}
            className={`flex-1 rounded-full py-2 transition ${scope === s ? "bg-white shadow-sm" : "text-stone-500"}`}
          >
            {s === "viertel" ? "Mein Viertel" : "Ganz München"}
          </button>
        ))}
      </div>

      {fact && (
        <Card className="flex gap-3 bg-amber-50 ring-amber-100">
          <Sparkles className="mt-0.5 size-5 shrink-0 text-amber-600" />
          <div className="text-sm">
            <p>{fact.text}</p>
            {fact.source && <p className="mt-1 text-xs text-amber-700/70">Quelle: {fact.source}</p>}
          </div>
        </Card>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : (
        <>
          {highlight && <PostCard post={highlight} highlight="Foto des Tages im Viertel" />}
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
          {posts.length === 0 && !highlight && (
            <p className="py-12 text-center text-sm text-stone-500">
              Noch keine Momente hier. Sei die/der Erste! ✨
            </p>
          )}
        </>
      )}
    </div>
  );
}
