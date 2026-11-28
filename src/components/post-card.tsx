"use client";

import { useState } from "react";
import { Heart, MessageCircle } from "lucide-react";
import { getSupabase } from "@/lib/supabase/client";
import type { FeedPost } from "@/lib/types";
import { imageUrl, timeAgo } from "@/lib/utils";
import { useAuth } from "./auth-provider";
import { Comments } from "./comments";

export function PostCard({ post, highlight }: { post: FeedPost; highlight?: string }) {
  const { session } = useAuth();
  const [liked, setLiked] = useState(post.liked_by_me);
  const [likes, setLikes] = useState(post.like_count);
  const [showComments, setShowComments] = useState(false);
  const isOwn = post.user_id === session?.user.id;

  async function toggleLike() {
    const supabase = getSupabase();
    const next = !liked;
    setLiked(next); // optimistisch
    setLikes((n) => n + (next ? 1 : -1));
    const { error } = next
      ? await supabase.from("likes").insert({ post_id: post.id })
      : await supabase.from("likes").delete().eq("post_id", post.id).eq("user_id", session!.user.id);
    if (error) {
      setLiked(!next);
      setLikes((n) => n + (next ? -1 : 1));
    }
  }

  return (
    <article className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5">
      {highlight && (
        <div className="bg-gradient-to-r from-sky-500 to-sky-400 px-4 py-2 text-xs font-semibold tracking-wide text-white uppercase">
          {highlight}
        </div>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={imageUrl(post.image_path)} alt={post.caption ?? "Foto"} className="aspect-[4/5] w-full object-cover" />
      <div className="space-y-2 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold">
            {isOwn ? "Du" : `@${post.username}`}
            {post.district_name && <span className="font-normal text-stone-500"> · {post.district_name}</span>}
          </span>
          <span className="text-xs text-stone-400">{timeAgo(post.created_at)}</span>
        </div>
        {post.caption && <p className="text-[15px] leading-snug">{post.caption}</p>}
        {post.status !== "approved" && (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {post.status === "pending" ? "Wird gerade geprüft …" : post.moderation_reason}
          </p>
        )}
        <div className="flex items-center gap-4 pt-1 text-stone-600">
          <button onClick={toggleLike} className="flex items-center gap-1.5 text-sm" aria-label="Gefällt mir">
            <Heart className={`size-5 transition ${liked ? "fill-rose-500 text-rose-500" : ""}`} />
            {likes}
          </button>
          <button onClick={() => setShowComments((s) => !s)} className="flex items-center gap-1.5 text-sm">
            <MessageCircle className="size-5" />
            {post.comment_count}
          </button>
        </div>
        {showComments && <Comments postId={post.id} />}
      </div>
    </article>
  );
}
