// Wer darf Import-/Admin-Functions auslösen?
//  - die Zeitsteuerung (pg_cron) mit Header x-cron-secret = Secret CRON_SECRET
//  - der Service-Role-Key (curl)
//  - eingeloggte Admins: is_admin() per PostgREST mit ihrem Token (ohne Session-Lookup, siehe send-push)
import { createClient } from "@supabase/supabase-js"

export async function isAdminOrCron(req: Request): Promise<boolean> {
  const cron = Deno.env.get("CRON_SECRET")
  if (cron && req.headers.get("x-cron-secret") === cron) return true
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim()
  if (!token) return false
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  if (token === service) return true
  const asUser = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY") ?? service, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await asUser.rpc("is_admin")
  return !error && data === true
}
