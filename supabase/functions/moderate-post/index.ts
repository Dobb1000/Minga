// moderate-post – prüft Foto + Caption per Vision-LLM auf Positivität
// Aufruf aus dem Frontend: supabase.functions.invoke("moderate-post", { body: { post_id } })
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
Bewerte Bild und Bildunterschrift zusammen.
Erlaubt: schöne, lustige, gemütliche, dankbare Momente – gerade auch kleine Alltagsdinge (Breze, Sonnenuntergang, Parkbank).
Nicht erlaubt: Beschwerden, Hate, Lästern, Politik-Streit, Gewalt, NSFW, Werbung,
Fotos, die fremde Personen erkennbar bloßstellen.
Antworte AUSSCHLIESSLICH mit JSON, ohne Markdown:
{"approved": boolean, "positivity": 0-10, "reason": "ein kurzer, freundlicher Satz auf Deutsch, du-Form"}`

type Verdict = { approved: boolean; positivity: number | null; reason: string }

async function moderate(image: Blob, caption: string | null): Promise<Verdict> {
  if (!API_KEY) {
    return { approved: true, positivity: null, reason: "Dev-Modus: kein ANTHROPIC_API_KEY gesetzt" }
  }

  const base64 = encodeBase64(new Uint8Array(await image.arrayBuffer()))
  const mediaType = image.type || "image/jpeg"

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
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
            { type: "text", text: `Bildunterschrift: ${caption?.trim() || "(keine)"}` },
          ],
        },
      ],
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
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    const { post_id } = await req.json().catch(() => ({}))
    if (!post_id) return Response.json({ error: "post_id fehlt" }, { status: 400 })

    const userId = ctx.userClaims?.id
    const admin = ctx.supabaseAdmin

    const { data: post, error } = await admin
      .from("posts")
      .select("id, user_id, image_path, caption, status")
      .eq("id", post_id)
      .single()

    if (error || !post) return Response.json({ error: "Post nicht gefunden" }, { status: 404 })
    if (post.user_id !== userId) return Response.json({ error: "Nicht dein Post" }, { status: 403 })
    if (post.status !== "pending") {
      return Response.json({ status: post.status })
    }

    let verdict: Verdict
    try {
      const { data: image, error: dlError } = await admin.storage.from("posts").download(post.image_path)
      if (dlError || !image) throw dlError ?? new Error("Bild nicht gefunden")
      verdict = await moderate(image, post.caption)
    } catch (e) {
      console.error("Moderation fehlgeschlagen:", e)
      verdict = FAIL_OPEN
        ? { approved: true, positivity: null, reason: "Moderation nicht erreichbar – automatisch freigegeben" }
        : { approved: false, positivity: null, reason: "Moderation gerade nicht erreichbar, versuch's gleich nochmal." }
    }

    const status = verdict.approved ? "approved" : "rejected"
    const { error: updError } = await admin
      .from("posts")
      .update({ status, positivity: verdict.positivity, moderation_reason: verdict.reason })
      .eq("id", post.id)

    if (updError) {
      console.error(updError)
      return Response.json({ error: "Update fehlgeschlagen" }, { status: 500 })
    }

    return Response.json({ status, positivity: verdict.positivity, reason: verdict.reason })
  }),
}
