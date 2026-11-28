"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Camera, PartyPopper, RotateCcw, Sparkles } from "lucide-react";
import { RequireAuth } from "@/components/require-auth";
import { useAuth } from "@/components/auth-provider";
import { Button, Card, Spinner, inputClass } from "@/components/ui";
import { getSupabase } from "@/lib/supabase/client";
import { compressImage, todayMunich } from "@/lib/utils";

type Phase = "checking" | "edit" | "uploading" | "moderating" | "approved" | "rejected" | "done-today";

export default function PostPage() {
  return (
    <RequireAuth>
      <NewPost />
    </RequireAuth>
  );
}

function NewPost() {
  const { session, refreshProfile } = useAuth();
  const fileInput = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<Phase>("checking");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [reason, setReason] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Schon gepostet heute?
  useEffect(() => {
    getSupabase()
      .from("posts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", session!.user.id)
      .eq("post_date", todayMunich())
      .neq("status", "rejected")
      .then(({ count }) => setPhase(count ? "done-today" : "edit"));
  }, [session]);

  function pick(f: File | undefined) {
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  }

  async function submit() {
    if (!file) return;
    setError(null);
    setPhase("uploading");
    const supabase = getSupabase();

    try {
      const blob = await compressImage(file);
      const path = `${session!.user.id}/${crypto.randomUUID()}.jpg`;
      const { error: upErr } = await supabase.storage.from("posts").upload(path, blob, { contentType: "image/jpeg" });
      if (upErr) throw upErr;

      const { data: post, error: insErr } = await supabase
        .from("posts")
        .insert({ image_path: path, caption: caption.trim() || null })
        .select("id")
        .single();
      if (insErr) {
        if (insErr.code === "23505") {
          setPhase("done-today");
          return;
        }
        throw insErr;
      }

      // KI-Filter aus? Dann hat die DB den Post schon freigegeben.
      const { data: fresh } = await supabase.from("posts").select("status").eq("id", post.id).single();
      if (fresh?.status === "approved") {
        setPhase("approved");
        refreshProfile();
        return;
      }

      setPhase("moderating");
      const { data, error: fnErr } = await supabase.functions.invoke("moderate-post", {
        body: { post_id: post.id },
      });
      if (fnErr) throw fnErr;

      setReason(data?.reason ?? null);
      setPhase(data?.status === "approved" ? "approved" : "rejected");
      refreshProfile();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Etwas ist schiefgelaufen");
      setPhase("edit");
    }
  }

  if (phase === "checking") {
    return (
      <div className="flex justify-center py-24">
        <Spinner />
      </div>
    );
  }

  if (phase === "done-today") {
    return (
      <Card className="mt-8 space-y-3 p-6 text-center">
        <PartyPopper className="mx-auto size-10 text-sky-600" />
        <p className="text-lg font-semibold">Dein Moment für heute ist schon drin!</p>
        <p className="text-sm text-stone-500">Ein Foto pro Tag, damit es besonders bleibt. Bis morgen 👋</p>
        <Link href="/" className="inline-block pt-2 text-sm font-semibold text-sky-600">
          Zum Feed →
        </Link>
      </Card>
    );
  }

  if (phase === "approved") {
    return (
      <Card className="mt-8 space-y-3 p-6 text-center">
        <PartyPopper className="mx-auto size-10 text-sky-600" />
        <p className="text-lg font-semibold">Schöner Moment! 🎉</p>
        {reason && <p className="text-sm text-stone-600">{reason}</p>}
        <p className="text-sm text-stone-500">+ Punkte & Streak gesichert.</p>
        <Link href="/" className="inline-block pt-2 text-sm font-semibold text-sky-600">
          Zum Feed →
        </Link>
      </Card>
    );
  }

  if (phase === "rejected") {
    return (
      <Card className="mt-8 space-y-4 p-6 text-center">
        <p className="text-4xl">🙈</p>
        <p className="text-lg font-semibold">Hmm, das passt nicht ganz zu minga.</p>
        {reason && <p className="text-sm text-stone-600">{reason}</p>}
        <Button
          variant="ghost"
          onClick={() => {
            setPhase("edit");
            setReason(null);
          }}
        >
          <RotateCcw className="size-4" /> Anderen Moment probieren
        </Button>
      </Card>
    );
  }

  const busy = phase === "uploading" || phase === "moderating";

  return (
    <div className="space-y-4 pt-2">
      <h1 className="font-display text-2xl font-semibold">Dein Moment heute</h1>

      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0])}
      />

      <button
        onClick={() => fileInput.current?.click()}
        disabled={busy}
        className="relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-3xl border-2 border-dashed border-stone-300 bg-white"
      >
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Vorschau" className="absolute inset-0 size-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-2 text-stone-500">
            <Camera className="size-10" />
            Foto aufnehmen oder auswählen
          </span>
        )}
      </button>

      <textarea
        className={`${inputClass} min-h-24 resize-none`}
        placeholder="Was macht diesen Moment schön?"
        value={caption}
        maxLength={280}
        onChange={(e) => setCaption(e.target.value)}
        disabled={busy}
      />

      {error && <p className="text-sm text-rose-600">{error}</p>}

      <Button onClick={submit} disabled={!file || busy} className="w-full">
        {phase === "uploading" && (
          <>
            <Spinner className="size-4 text-white" /> Lädt hoch …
          </>
        )}
        {phase === "moderating" && (
          <>
            <Sparkles className="size-4 animate-pulse" /> KI checkt die Vibes …
          </>
        )}
        {phase === "edit" && "Moment teilen"}
      </Button>
    </div>
  );
}
