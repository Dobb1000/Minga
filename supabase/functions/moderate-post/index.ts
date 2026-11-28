// moderate-post – prüft einen Moment (Text + optional Foto) per LLM auf Positivität
// Aufruf aus dem Frontend: supabase.functions.invoke("moderate-post", { body: { moment_id } })
// Nur nötig, wenn app_settings.moderation_enabled = true
//
// Secrets (einmalig setzen):
//   npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
//   optional: MODERATION_MODEL=claude-haiku-5-5   MODERATION_FAIL_OPEN=true

import "@supabase/functions-js/edge-runtime.d.ts"
import { withSupabase } from "@supabase/server"
import { encodeBase64 } from "@std/encoding/base64"

const MODEL = Deno.env.get("MODERATION_MODEL") ?? "claude-haiku-5-5"
const API_KEY = Deno.env.get("ANTHROPIC_API_KEY")
const FAIL_OPEN = (Deno.env.get("MODERATION_FAIL_OPEN") ?? "true") === "true"

const SYSTEM_PROMPT = `Du moderierst „minga.“, eine Social-App nur für positive Alltagsmomente in München.
Bewerte den Text (und das Foto, falls vorhanden) zusammen.
Erlaubt: schöne, lustige, gemütliche, dankbare Momente – gerade auch kleine Alltagsdinge (Breze, Sonnenuntergang, Parkbank).
Nicht erlaubt: Beschwerden, Hate, Lästern, Politik-Streit, Gewalt, NSFW, Werbung,
Fotos, die fremde Personen erkennbar bloßstellen.
Antworte AUSSCHLIESSLICH mit JSON, ohne Markdown:
{"approved": boolean, "positivity": 0-10, "reason": "ein kurzer, freundlicher Satz auf Deutsch, du-Form"}`

type Verdict = { approved: boolean; positivity: number | null; reason: string }

async function moderate(text: string, image: Blob | null): Promise<Verdict> {
  if (!API_KEY) {
    return { approved: true, positivity: null, reason: "Dev-Modus: kein ANTHROPIC_API_KEY gesetzt" }
  }

  const content: unknown[] = []
  if (image) {
    content.push({
      type: "image",
      source: { type: "base64", media_type: image.type || "image/jpeg", data: encodeBase64(new Uint8Array(await image.arrayBuffer())) },
    })
  }
  content.push({ type: "text", text: `Moment: ${text}` })

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": API_KEY,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 200,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content }],
    }),
  })

  if (!res.ok) throw new Error(`LLM ${res.status}: ${await res.text()}`)

  const data = await res.json()
  const text: string = data.content?.find((c: { type: string }) => c.type === "text")?.text ?? ""
  const json = text.match(/\{[\s\S]*\}/)?.[0]
  if (!json) throw new Error(`Keine JSON-Antwort: ${text}`)

  const parsed = JSON.parse(json)
  return {
    approved: Boolean(parsed.approved),
    positivity: typeof parsed.positivity === "number"
      ? Math.max(0, Math.min(10, Math.round(parsed.positivity)))
      : null,
    reason: String(parsed.reason ?? ""),
  }
}

export default {
  // "publishable": minga. hat keinen Login – der Publishable Key reicht
  fetch: withSupabase({ auth: "publishable" }, async (req, ctx) => {
    const { moment_id } = await req.json().catch(() => ({}))
    if (!moment_id) return Response.json({ error: "moment_id fehlt" }, { status: 400 })

    const admin = ctx.supabaseAdmin
    const { data: m, error } = await admin
      .from("moments")
      .select("id, text, image_path, status")
      .eq("id", moment_id)
      .single()

    if (error || !m) return Response.json({ error: "Moment nicht gefunden" }, { status: 404 })
    if (m.status !== "pending") return Response.json({ status: m.status })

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
      verdict = FAIL_OPEN
        ? { approved: true, positivity: null, reason: "" }
        : { approved: false, positivity: null, reason: "Die Prüfung ist gerade nicht erreichbar, versuch's gleich nochmal." }
    }

    const status = verdict.approved ? "approved" : "rejected"
    await admin.from("moments").update({ status, moderation_reason: verdict.reason }).eq("id", m.id)
    return Response.json({ status, reason: verdict.reason })
  }),
}
