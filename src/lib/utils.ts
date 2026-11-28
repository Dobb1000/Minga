import { getSupabase } from "./supabase/client";

/** YYYY-MM-DD in Münchner Zeit */
export function todayMunich(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(d);
}

/** Streak zählt nur, wenn heute oder gestern gepostet wurde */
export function effectiveStreak(streak: number, lastPostDate: string | null) {
  if (!lastPostDate) return 0;
  return lastPostDate === todayMunich() || lastPostDate === todayMunich(-1) ? streak : 0;
}

export function imageUrl(path: string) {
  return getSupabase().storage.from("posts").getPublicUrl(path).data.publicUrl;
}

export function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "gerade eben";
  if (diff < 3600) return `vor ${Math.floor(diff / 60)} Min.`;
  if (diff < 86400) return `vor ${Math.floor(diff / 3600)} Std.`;
  return new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "short" });
}

/** Foto im Browser verkleinern (max. 1280px, JPEG) – spart Upload-Zeit & LLM-Tokens */
export async function compressImage(file: File, maxSize = 1280, quality = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Bild konnte nicht verarbeitet werden"))), "image/jpeg", quality),
  );
}
