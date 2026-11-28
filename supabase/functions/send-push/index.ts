// send-push – schickt eine Push-Benachrichtigung an die abonnierten Geräte. Nur für Admins (Test/Broadcast im Admin-Panel).
//
//   supabase.functions.invoke("send-push", { body: { title, body, url: "/neues", target: "me" } })
//   target: "me" (nur eigene Geräte – zum Testen) | "all" | "morning" | "challenge" | "moments" (Abonnenten laut Einstellungen)
//
// Secrets (einmalig):  npx supabase secrets set --env-file supabase/.env.push
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT
// Verschlüsselung/VAPID-Header macht web-push, gesendet wird per fetch (läuft so stabil in Deno).

import { createClient } from "@supabase/supabase-js"
import webpush from "web-push"

const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
const VAPID_PUBLIC = Deno.env.get("VAPID_PUBLIC_KEY")
const VAPID_PRIVATE = Deno.env.get("VAPID_PRIVATE_KEY")
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT") ?? "https://minga-alpha.vercel.app"
const PARALLEL = 10

const admin = createClient(Deno.env.get("SUPABASE_URL")!, SERVICE_KEY, { auth: { persistSession: false } })

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } })

type Target = "me" | "all" | "morning" | "challenge" | "moments"
const TOPIC: Record<string, string> = { morning: "notify_morning", challenge: "notify_challenge", moments: "notify_moments" }
type Sub = { id: string; endpoint: string; p256dh: string; auth: string }

/**
 * Admin-Check mit dem Token des Aufrufers über die Datenbank (is_admin() per PostgREST).
 * Bewusst NICHT auth.getUser(): das scheitert mit „Session not found“, sobald die Server-Session
 * beendet wurde (z. B. Abmelden auf einem anderen Gerät), obwohl das Token noch gültig ist.
 */
async function adminFromToken(token: string): Promise<string | null> {
  const asUser = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY") ?? SERVICE_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await asUser.rpc("is_admin")
  if (error) console.warn("Admin-Check fehlgeschlagen:", error.message)
  if (error || data !== true) return null
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")
    const payload = JSON.parse(atob(part + "=".repeat((4 - (part.length % 4)) % 4)))
    return typeof payload.sub === "string" ? payload.sub : null
  } catch {
    return null
  }
}

/** Eingeloggter Admin (oder Service-Role-Key per curl) → seine User-ID bzw. "service" */
async function caller(req: Request): Promise<string | null> {
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim()
  if (!token) return null
  if (token === SERVICE_KEY) return "service"
  return adminFromToken(token)
}

async function subscriptions(target: Target, me: string): Promise<Sub[]> {
  let q = admin.from("push_subscriptions").select("id, endpoint, p256dh, auth")
  if (target === "me") q = q.eq("user_id", me)
  else if (TOPIC[target]) {
    const { data: users, error } = await admin.from("profiles").select("id").eq(TOPIC[target], true)
    if (error) throw error
    const ids = (users ?? []).map((u) => u.id)
    if (!ids.length) return []
    q = q.in("user_id", ids)
  }
  const { data, error } = await q.limit(5000)
  if (error) throw error
  return (data ?? []) as Sub[]
}

async function sendOne(sub: Sub, payload: string) {
  const req = webpush.generateRequestDetails(
    { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
    payload,
    { TTL: 60 * 60 * 12, urgency: "normal", vapidDetails: { subject: VAPID_SUBJECT, publicKey: VAPID_PUBLIC!, privateKey: VAPID_PRIVATE! } },
  )
  // Header als Strings; Content-Length setzt fetch selbst
  const headers = Object.fromEntries(
    Object.entries(req.headers as Record<string, unknown>)
      .filter(([k]) => k.toLowerCase() !== "content-length")
      .map(([k, v]) => [k, String(v)]),
  )
  const res = await fetch(req.endpoint, { method: req.method, headers, body: new Uint8Array(req.body as Uint8Array) })
  const text = res.ok ? "" : (await res.text()).slice(0, 200)
  return { status: res.status, ok: res.ok, text }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS })
  if (req.method !== "POST") return json({ error: "Nur POST" }, 405)

  try {
    const me = await caller(req)
    if (!me) return json({ error: "Nur für Admins" }, 403)
    if (!VAPID_PUBLIC || !VAPID_PRIVATE) {
      return json({ error: "VAPID-Schlüssel fehlen – einmalig: npx supabase secrets set --env-file supabase/.env.push" }, 500)
    }

    const body = await req.json().catch(() => ({}))
    const title = String(body.title ?? "").trim().slice(0, 80)
    const text = String(body.body ?? "").trim().slice(0, 240)
    const url = typeof body.url === "string" && /^\/[^/\\]/.test(body.url) ? body.url.slice(0, 200) : "/" // nur Pfade innerhalb der App
    const target: Target = ["me", "all", "morning", "challenge", "moments"].includes(body.target) ? body.target : "me"
    if (!title) return json({ error: "Titel fehlt" }, 400)
    if (target === "me" && me === "service") return json({ error: "„Nur ich“ geht nur mit Admin-Login" }, 400)

    const subs = await subscriptions(target, me)
    const payload = JSON.stringify({ title, body: text, url, tag: `minga-${Date.now()}` })

    let sent = 0
    let failed = 0
    const gone: string[] = []
    const okIds: string[] = []
    const errors: string[] = []
    let i = 0
    await Promise.all(
      Array.from({ length: Math.min(PARALLEL, subs.length) }, async () => {
        while (i < subs.length) {
          const s = subs[i++]
          try {
            const r = await sendOne(s, payload)
            if (r.ok) {
              sent++
              okIds.push(s.id)
            } else if (r.status === 404 || r.status === 410) {
              gone.push(s.id) // Abo abgelaufen/abgemeldet → aufräumen
            } else {
              failed++
              if (errors.length < 3) errors.push(`${r.status}: ${r.text}`)
            }
          } catch (e) {
            failed++
            if (errors.length < 3) errors.push(String(e).slice(0, 200))
          }
        }
      }),
    )

    if (gone.length) await admin.from("push_subscriptions").delete().in("id", gone)
    if (okIds.length) await admin.from("push_subscriptions").update({ last_used_at: new Date().toISOString() }).in("id", okIds)

    console.log("Push gesendet:", JSON.stringify({ target, total: subs.length, sent, removed: gone.length, failed }))
    return json({ target, total: subs.length, sent, removed: gone.length, failed, errors })
  } catch (e) {
    console.error(e)
    return json({ error: String(e) }, 500)
  }
})
