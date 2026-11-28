// HTML/RSS → lesbarer Text für die KI. Links, die keepLink(url) erlaubt, bleiben als [URL] hinter dem Linktext stehen.
const ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…",
  auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü", szlig: "ß", euro: "€", bdquo: "„", ldquo: "“", rdquo: "”",
}

/**
 * @param {string} html
 * @param {string} base
 * @param {(url: string) => boolean} [keepLink]
 */
export function htmlToText(html, base, keepLink = () => false) {
  let t = String(html)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<(script|style|noscript|svg|head|header|footer|nav|form|iframe)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
  t = t.replace(/<a\b[^>]*href\s*=\s*"([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href, inner) => {
    let url = ""
    try {
      url = new URL(href.replace(/&amp;/g, "&"), base).href
    } catch {
      url = ""
    }
    return ` ${inner} ${url && keepLink(url) ? `[${url}]` : ""} `
  })
  return t
    .replace(/<(br|\/p|\/div|\/li|\/h\d|\/article|\/section|\/tr|\/item|\/title)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n] ?? m)
    .replace(/[ \t\r\f\v]+/g, " ")
    .replace(/\n\s*/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim()
}

/** Seite laden (mit Zeitlimit) und als Text zurückgeben */
export async function fetchText(url, keepLink, maxChars = 40000) {
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (minga. HackaTUM-App)", "Accept-Language": "de-DE" },
    signal: AbortSignal.timeout(20000),
  })
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return htmlToText(await res.text(), url, keepLink).slice(0, maxChars)
}
