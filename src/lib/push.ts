"use client";

import { getSupabase } from "./supabase/client";

/** Öffentlicher VAPID-Schlüssel (darf ins Repo). Der private liegt als Secret bei der Edge Function send-push. */
export const VAPID_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "BCL8m3HFHTOp23SZnJOBE8T7dknr-i_gFTYOznjyTqKrL8fsCMBhvuR2SCGFTkepHuiPLXyqmABGANoQDO5HJow";

/** on = Gerät bekommt Pushs · off = aus · denied = im Browser blockiert · install = iPhone: erst zum Homescreen hinzufügen · unsupported */
export type PushState = "on" | "off" | "denied" | "install" | "unsupported";

const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent);
const standalone = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

function keyBytes(base64url: string) {
  const b64 = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function registration() {
  const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
  await navigator.serviceWorker.ready;
  return reg;
}

async function save(sub: PushSubscription) {
  const j = sub.toJSON();
  const { error } = await getSupabase().rpc("save_push_subscription", {
    p_endpoint: j.endpoint,
    p_p256dh: j.keys?.p256dh,
    p_auth: j.keys?.auth,
    p_user_agent: navigator.userAgent,
  });
  if (error) throw new Error(error.message);
}

export async function getPushState(): Promise<PushState> {
  if (typeof window === "undefined") return "unsupported";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return isIOS() && !standalone() ? "install" : "unsupported";
  }
  if (Notification.permission === "denied") return "denied";
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  return sub && Notification.permission === "granted" ? "on" : "off";
}

/** Fragt nach Erlaubnis (muss aus einem Klick heraus passieren – sonst blockt iOS) und meldet das Gerät an. */
export async function enablePush(): Promise<PushState> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return isIOS() && !standalone() ? "install" : "unsupported";
  }
  // Erlaubnis als Erstes – iOS akzeptiert die Abfrage nur direkt aus dem Klick heraus (vor anderen awaits)
  const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (perm !== "granted") return perm === "denied" ? "denied" : "off";
  const reg = await registration();
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) }));
  await save(sub);
  return "on";
}

export async function disablePush(): Promise<PushState> {
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    await getSupabase().rpc("delete_push_subscription", { p_endpoint: sub.endpoint });
    await sub.unsubscribe();
  }
  return "off";
}

/** Bestehendes Abo erneut speichern – ordnet das Gerät nach dem Login dem Konto zu */
export async function syncPush() {
  if ((await getPushState()) !== "on") return;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (sub) await save(sub).catch(() => {});
}

export const PUSH_HINT: Record<PushState, string> = {
  on: "Aktiv auf diesem Gerät",
  off: "Aus auf diesem Gerät",
  denied: "Im Browser blockiert – in den Systemeinstellungen erlauben",
  install: "Erst minga. zum Home-Bildschirm hinzufügen",
  unsupported: "Dieser Browser kann keine Push-Nachrichten",
};
