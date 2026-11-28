"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { getSupabase } from "@/lib/supabase/client";
import type { Comment } from "@/lib/types";

export function Comments({ postId }: { postId: string }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  async function load() {
    const { data } = await getSupabase()
      .from("comments")
      .select("id, post_id, user_id, body, created_at, profiles(username)")
      .eq("post_id", postId)
      .order("created_at");
    setComments((data as unknown as Comment[]) ?? []);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    // TODO: Kommentare ebenfalls über die KI-Moderation schicken
    const { error } = await getSupabase().from("comments").insert({ post_id: postId, body: body.trim() });
    setSending(false);
    if (!error) {
      setBody("");
      load();
    }
  }

  return (
    <div className="space-y-2 border-t border-stone-100 pt-3">
      {comments.map((c) => (
        <p key={c.id} className="text-sm">
          <span className="font-semibold">@{c.profiles?.username}</span> {c.body}
        </p>
      ))}
      {comments.length === 0 && <p className="text-sm text-stone-400">Noch keine Kommentare – sag was Nettes!</p>}
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={300}
          placeholder="Kommentar …"
          className="flex-1 rounded-full bg-stone-100 px-4 py-2 text-sm outline-none"
        />
        <button disabled={sending} className="rounded-full bg-sky-600 p-2 text-white disabled:opacity-50" aria-label="Senden">
          <Send className="size-4" />
        </button>
      </form>
    </div>
  );
}
