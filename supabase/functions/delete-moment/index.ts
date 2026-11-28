import { createClient } from "@supabase/supabase-js"

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
})

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } })

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS })
  if (req.method !== "POST") return json({ error: "Methode nicht erlaubt" }, 405)

  try {
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "")
    if (!token) return json({ error: "Bitte melde dich an, um eigene Momente zu löschen." }, 401)

    const { data: { user }, error: authError } = await admin.auth.getUser(token)
    if (authError || !user) return json({ error: "Deine Anmeldung ist abgelaufen. Bitte melde dich erneut an." }, 401)

    const body = await req.json().catch(() => null)
    const momentId = body?.moment_id
    if (typeof momentId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(momentId)) {
      return json({ error: "Ungültiger Moment." }, 400)
    }

    const { data: moment, error: readError } = await admin
      .from("moments")
      .select("id, image_path")
      .eq("id", momentId)
      .eq("user_id", user.id)
      .maybeSingle()
    if (readError) throw readError
    if (!moment) return json({ error: "Moment nicht gefunden oder gehört nicht dir." }, 404)

    const { data: deleted, error: deleteError } = await admin
      .from("moments")
      .delete()
      .eq("id", moment.id)
      .eq("user_id", user.id)
      .select("id")
      .maybeSingle()
    if (deleteError) throw deleteError
    if (!deleted) return json({ error: "Der Moment wurde nicht gelöscht. Bitte lade die Pinnwand neu und versuch es erneut." }, 409)

    let warning: string | undefined
    if (moment.image_path) {
      const { error: imageError } = await admin.storage.from("posts").remove([moment.image_path])
      if (imageError) {
        console.error("[delete-moment] Moment gelöscht, Foto-Bereinigung fehlgeschlagen:", imageError)
        warning = "Der Beitrag wurde gelöscht, sein Foto konnte aber nicht aus dem Speicher entfernt werden."
      }
    }

    return json({ success: true, warning })
  } catch (error) {
    console.error("[delete-moment]", error)
    return json({ error: "Der Moment konnte nicht gelöscht werden. Bitte versuch es erneut." }, 500)
  }
})
