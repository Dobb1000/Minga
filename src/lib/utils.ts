import { getSupabase } from "./supabase/client";

/** YYYY-MM-DD in Münchner Zeit */
export function todayMunich(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(d);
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

export const fmt = (n: number) => n.toLocaleString("de-DE");

/** Anonyme, zufällige Browser-ID (für Challenge-Teilnahme, ohne Login) */
export function clientId() {
  const KEY = "minga.client";
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}

/** Foto im Browser verkleinern (max. 1280px, JPEG) */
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

export function avatarUrl(path: string | null | undefined) {
  if (!path) return null;
  return getSupabase().storage.from("avatars").getPublicUrl(path).data.publicUrl;
}

export function initials(name: string | null | undefined) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

/** Avatar hochladen (quadratisch zugeschnitten, 400px) – gibt den Storage-Pfad zurück */
export async function uploadAvatar(userId: string, file: File) {
  const bitmap = await createImageBitmap(file);
  const size = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 400;
  canvas
    .getContext("2d")!
    .drawImage(bitmap, (bitmap.width - size) / 2, (bitmap.height - size) / 2, size, size, 0, 0, 400, 400);
  const blob: Blob = await new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("Bild konnte nicht verarbeitet werden"))), "image/jpeg", 0.85),
  );
  // neuer Dateiname pro Upload → kein Cache-Problem beim Profilbild-Wechsel
  const path = `${userId}/avatar-${Date.now()}.jpg`;
  const { error } = await getSupabase().storage.from("avatars").upload(path, blob, { contentType: "image/jpeg" });
  if (error) throw error;
  return path;
}
