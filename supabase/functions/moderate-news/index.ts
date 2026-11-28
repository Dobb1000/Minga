// moderate-news – die KI prüft Nachrichten, bevor sie in „Neues“ erscheinen: positiv? seriös? keine Manipulation?
// Die eigentliche Prüflogik (Prompt, Filter, Entscheidung) steckt in core.mjs – siehe dort zum Injection-Schutz.
//
// Aufruf (nur Admins bzw. Service-Role-Key):
//   supabase.functions.invoke("moderate-news", { body: { ids: ["…"] } })            → bestimmte News prüfen
//   supabase.functions.invoke("moderate-news", { body: { scope: "pending" } })       → alle wartenden News
//   supabase.functions.invoke("moderate-news", { body: { scope: "all", since } })    → alle News (außer manuell entschiedene)
// Pro Aufruf max. 20 News; die Antwort enthält „remaining“ – mit demselben „since“ weiter aufrufen, bis 0.
//
// Secrets:  ANTHROPIC_API_KEY (wie bei moderate-post)
// optional: NEWS_MODERATION_MODEL (Default MODERATION_MODEL bzw. claude-haiku-5-5), NEWS_MIN_POSITIVITY (Default 6)

import { createClient } from "@supabase/supabase-js"
import { MIN_POSITIVITY, moderateNews } from "./core.mjs"

const MODEL = Deno.env.get("NEWS_MODERATION_MODEL") ?? Deno.env.get("MODERATION_MODEL") ?? "claude-haiku-5-5"
const API_KEY = Deno.env.get("ANTHROPIC_API_KEY")
const MIN = Number(Deno.env.get("NEWS_MIN_POSITIVITY") ?? MIN_POSITIVITY) || MIN_POSITIVITY
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
const BATCH = 20
const PARALLEL = 4

const admin = createClient(Deno.env.get("SUPABASE_URL")!, SERVICE_KEY, { auth: { persistSession: false } })

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } })

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const COLS = "id, category, title, summary, body, source, source_url, image_url, status, checked_by"

type NewsRow = {
  id: string
  category: string
  title: string
  summary: string
  body: string | null
  source: string
  source_url: string | null
  image_url: string | null
  status: "pending" | "approved" | "rejected"
  checked_by: string | null
}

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

/** Nur eingeloggte Admins (oder der Service-Role-Key, z. B. per curl) dürfen prüfen lassen */
async function isAuthorized(req: Request) {
  const cron = Deno.env.get("CRON_SECRET")
  if (cron && req.headers.get("x-cron-secret") === cron) return true
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim()
  if (!token) return false
  if (token === SERVICE_KEY) return true
  return (await adminFromToken(token)) !== null
}

async function checkOne(n: NewsRow) {
  const now = new Date().toISOString()
  try {
    const v = await moderateNews(n, { apiKey: API_KEY, model: MODEL, minPositivity: MIN })
    const status = v.approved ? "approved" : "rejected"
    const { error } = await admin
      .from("news")
      .update({
        status,
        moderation_reason: v.reason || null,
        positivity: v.positivity,
        concerns: v.concerns,
        checked_by: v.checkedBy,
        checked_at: now,
      })
      .eq("id", n.id)
    if (error) throw error
    console.log("News geprüft:", JSON.stringify({ id: n.id, status, positivity: v.positivity, concerns: v.concerns, by: v.checkedBy }))
    return { id: n.id, title: n.title, status, reason: v.reason, positivity: v.positivity, concerns: v.concerns, checked_by: v.checkedBy }
  } catch (e) {
    // Fehler → nie automatisch freigeben: Status bleibt, wie er war (neue News bleiben „wartet“)
    const error = String(e).slice(0, 300)
    console.error("News-Prüfung fehlgeschlagen:", n.id, error)
    await admin
      .from("news")
      .update({ moderation_reason: `KI nicht erreicht – bitte nochmal prüfen. (${error.slice(0, 160)})`, checked_by: "error", checked_at: now })
      .eq("id", n.id)
    return { id: n.id, title: n.title, status: n.status, checked_by: "error", error }
  }
}

/** Parallel, aber höchstens PARALLEL gleichzeitig (Rate Limits) */
async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>) {
  const out: R[] = new Array(items.length)
  let i = 0
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++
        out[idx] = await fn(items[idx])
      }
    }),
  )
  return out
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS })
  if (req.method !== "POST") return json({ error: "Nur POST" }, 405)

  try {
    if (!(await isAuthorized(req))) return json({ error: "Nur für Admins" }, 403)

    const body = await req.json().catch(() => ({}))
    const ids: string[] | null = Array.isArray(body.ids) ? body.ids.filter((x: unknown) => typeof x === "string" && UUID.test(x)).slice(0, BATCH) : null
    const scope = body.scope === "all" ? "all" : "pending"
    const since = typeof body.since === "string" && !Number.isNaN(Date.parse(body.since)) ? new Date(body.since).toISOString() : new Date().toISOString()

    // Auswahl: bestimmte IDs – oder alle, die in diesem Durchlauf (seit „since“) noch nicht dran waren
    const select = (cols: string, opts?: { count: "exact"; head: true }) => {
      let q = admin.from("news").select(cols, opts)
      if (ids) return q.in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"])
      q = q.or(`checked_at.is.null,checked_at.lt."${since}"`)
      return scope === "pending" ? q.eq("status", "pending") : q.or("checked_by.is.null,checked_by.neq.admin")
    }

    const { data, error } = await select(COLS).order("published_at", { ascending: false }).limit(BATCH)
    if (error) throw error
    const rows = (data ?? []) as unknown as NewsRow[]

    const results = await mapLimit(rows, PARALLEL, checkOne)

    let remaining = 0
    if (!ids) {
      const { count, error: cErr } = await select("id", { count: "exact", head: true })
      if (cErr) throw cErr
      remaining = count ?? 0
    }

    return json({
      checked: results.length,
      approved: results.filter((r) => r.status === "approved" && r.checked_by !== "error").length,
      rejected: results.filter((r) => r.status === "rejected" && r.checked_by !== "error").length,
      failed: results.filter((r) => r.checked_by === "error").length,
      remaining,
      since,
      results,
    })
  } catch (e) {
    console.error(e)
    return json({ error: String(e) }, 500)
  }
})
