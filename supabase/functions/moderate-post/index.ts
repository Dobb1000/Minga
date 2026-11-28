// moderate-post – prüft einen Moment (Text + optional Foto) per Claude auf Positivität.
// Aufruf aus dem Frontend: supabase.functions.invoke("moderate-post", { body: { moment_id } })
// Nur aktiv, wenn app_settings.moderation_enabled = true.
//
// Secrets:  npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
// optional: MODERATION_MODEL (Default claude-haiku-5-5), MODERATION_FAIL_OPEN (Default true)

import { createClient } from "@supabase/supabase-js"

const MODEL = Deno.env.get("MODERATION_MODEL") ?? "claude-haiku-5-5"
const API_KEY = Deno.env.get("ANTHROPIC_API_KEY")
const FAIL_OPEN = (Deno.env.get("MODERATION_FAIL_OPEN") ?? "true") === "true"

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

const SYSTEM_PROMPT = `Du moderierst „minga.“, eine App nur für positive Alltagsmomente in München.
Bewerte den Text (und das Foto, falls vorhanden).
Erlaubt: schöne, lustige, gemütliche, dankbare Momente – gerade auch kleine Alltagsdinge (Breze, Sonnenuntergang, Parkbank).
Nicht erlaubt: Beschwerden, Hate, Lästern, Politik-Streit, Gewalt, NSFW, Werbung, persönliche Daten,
Fotos, die fremde Personen erkennbar bloßstellen.
Antworte AUSSCHLIESSLICH mit JSON, ohne Markdown:
{"approved": boolean, "reason": "ein kurzer, freundlicher Satz auf Deutsch, du-Form"}`

type Verdict = { approved: boolean; reason: string; checkedBy: "ai" | "fallback"; error?: string }

function toBase64(bytes: Uint8Array) {
  let bin = ""
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}

async function moderate(text: string, image: Blob | null): Promise<Verdict> {
  if (!API_KEY) return { approved: true, reason: "", checkedBy: "fallback", error: "ANTHROPIC_API_KEY fehlt" }

  const content: unknown[] = []
  if (image) {
    content.push({
      type: "image",
      source: { type: "base64", media_type: image.type || "image/jpeg", data: toBase64(new Uint8Array(await image.arrayBuffer())) },
    })
  }
  content.push({ type: "text", text: `Moment: ${text}` })

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: 200, system: SYSTEM_PROMPT, messages: [{ role: "user", content }] }),
  })
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${await res.text()}`)

  const data = await res.json()
  const out: string = data.content?.find((c: { type: string }) => c.type === "text")?.text ?? ""
  const match = out.match(/\{[\s\S]*\}/)
  if (!match) throw new Error(`Keine JSON-Antwort: ${out}`)
  const parsed = JSON.parse(match[0])
  return { approved: Boolean(parsed.approved), reason: String(parsed.reason ?? ""), checkedBy: "ai" }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS })

  try {
    const { moment_id } = await req.json().catch(() => ({}))
    if (!moment_id) return json({ error: "moment_id fehlt" }, 400)

    const { data: m, error } = await admin
      .from("moments")
      .select("id, text, image_path, status")
      .eq("id", moment_id)
      .maybeSingle()
    if (error) throw error
    if (!m) return json({ error: "Moment nicht gefunden" }, 404)
    if (m.status !== "pending") return json({ status: m.status })

    let verdict: Verdict
    try {
      let image: Blob | null = null
      if (m.image_path) {
        const { data } = await admin.storage.from("posts").download(m.image_path)
        image = data ?? null
      }
      verdict = await moderate(m.text, image)
    } catch (e) {
      console.error("Moderation fehlgeschlagen:", e)
      const error = String(e).slice(0, 500)
      verdict = FAIL_OPEN
        ? { approved: true, reason: "", checkedBy: "fallback", error }
        : { approved: false, reason: "Die Prüfung ist gerade nicht erreichbar, versuch's gleich nochmal.", checkedBy: "fallback", error }
    }

    if (!verdict.approved) {
      // Abgelehnt → nichts speichern: Foto und Eintrag löschen
      if (m.image_path) await admin.storage.from("posts").remove([m.image_path])
      const { error: delErr } = await admin.from("moments").delete().eq("id", m.id)
      if (delErr) throw delErr
      return json({ status: "rejected", reason: verdict.reason, checked_by: verdict.checkedBy, error: verdict.error })
    }

    const { error: updErr } = await admin
      .from("moments")
      .update({ status: "approved", moderation_reason: null })
      .eq("id", m.id)
    if (updErr) throw updErr

    return json({ status: "approved", reason: verdict.reason, checked_by: verdict.checkedBy, error: verdict.error })
  } catch (e) {
    console.error(e)
    return json({ error: String(e) }, 500)
  }
})
