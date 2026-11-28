// Schimpfwort-Filter für minga. – reines JavaScript (Deno-Edge-Functions + Node-Testskripte).
// Erste, harte Verteidigungslinie VOR der KI: häufige Schimpfwörter, Beleidigungen und Vulgärausdrücke
// in vielen Sprachen und Schriften – auch verschleiert:
//   Leetspeak (f4ck, $h1t), Sternchen (f*ck, sch***e), Punkte/Striche (f.u.c.k), Leerzeichen (f u c k),
//   gedehnte Buchstaben (fuuuck), Akzente (fück), Vollbreite/Sonderzeichen, kyrillische Doppelgänger (fuсk)
// Alles, was hier nicht steht, prüft die KI (Prompt: null Toleranz, alle Sprachen).

const INVISIBLE = /[­͏؜ᅟᅠ឴឵᠎​-‏‪-‮⁠-⁤⁦-⁯ㅤ﻿ﾠ]/g

// Kyrillische/griechische Doppelgänger → lateinisch (nur für die Latein-Prüfung)
const HOMO = {
  а: "a", в: "b", е: "e", ё: "e", к: "k", м: "m", н: "h", о: "o", р: "p", с: "c", т: "t", у: "y", х: "x",
  і: "i", ї: "i", ј: "j", ѕ: "s", ԁ: "d", һ: "h", ӏ: "l", ԛ: "q", ԝ: "w",
  α: "a", β: "b", ε: "e", η: "n", ι: "i", κ: "k", ν: "v", ο: "o", ρ: "p", τ: "t", υ: "u", χ: "x", ϲ: "c",
}

// Mögliche Schreibweisen je Buchstabe (Leetspeak). Akzente sind vorher schon entfernt.
const VARIANTS = {
  a: "a4@", b: "b8", c: "ck(", e: "e3€", g: "g9", h: "h#", i: "i1!|y", l: "l1|", o: "o0",
  s: "s5$", t: "t7+", u: "uv4",
}
const WILDCARD = "*#?%" // Platzhalter mitten im Wort: f*ck, sch**e
const SEP = "[._\\-*~'\"`´^°|/\\\\+,]*" // Trennzeichen zwischen Buchstaben: f.u.c.k, f-u-c-k
const SUFFIX = "(?:e|en|er|ern|es|s|st|t|te|ten|ing|in|ed|y|ies|a|as|o|os|i|ers|ed|z)?"

const escapeClass = (s) => s.replace(/[\\\]\[^-]/g, "\\$&")

function letterClass(ch, interior) {
  if (ch === " ") return "[\\s._\\-*]+" // Phrasen: Wortgrenze
  const cls = (VARIANTS[ch] ?? ch) + (interior ? WILDCARD : "")
  return `[${escapeClass(cls)}]+` // + erlaubt gedehnte Buchstaben (fuuuck)
}

function wordSource(word) {
  const chars = [...word]
  return chars.map((ch, i) => letterClass(ch, i > 0 && i < chars.length - 1)).join(SEP)
}

// ---------------------------------------------------------------------------
// Listen (klein, ohne Akzente, ß → ss)
// ANYWHERE: eindeutig – auch mitten in zusammengesetzten Wörtern („Drecksarschloch“)
// BOUNDED:  nur als eigenes Wort (+ übliche Endungen), damit „Musik“, „Klasse“, „Shiitake“ frei bleiben
// ---------------------------------------------------------------------------
const ANYWHERE = [
  // Deutsch / Bairisch
  "arschloch", "arschgeige", "arschgesicht", "arschkriecher", "wichser", "wixer", "hurensohn", "hurenkind",
  "missgeburt", "drecksau", "dreckssau", "drecksack", "schlampe", "fotze", "schwuchtel", "kanake", "kanacke",
  "vollidiot", "vollpfosten", "hackfresse", "scheiss", "scheis", "verfickt", "abgefuckt", "dummfick",
  "fickdich", "verpissdich", "leckmich", "saupreiss", "dumme sau", "blode sau", "saupack", "saukopf", "hirnamputiert", "dumpfbacke",
  // Englisch
  "fuck", "motherf", "asshole", "arsehole", "dickhead", "dumbass", "jackass", "bitch", "nigger", "nigga",
  "faggot", "bullshit", "dipshit", "shithead", "cocksucker", "wanker", "retarded", "douchebag",
  // Türkisch
  "orospu", "orosbu", "kahretsin", "siktir", "sikerim", "siktig", "sikeyim", "pezevenk", "gotveren", "yarrak", "amina koy", "aminakoy",
  // Arabisch (lateinisch)
  "sharmut", "charmut", "scharmut", "sharmout", "charmout", "scharmout", "sharmoot", "kos omak", "kuss emak", "kus emak", "koss omak", "manyak",
  // Russisch / Ukrainisch (lateinisch)
  "blyat", "blyad", "bljat", "bljad", "pizdec", "pizdets", "pizda", "nahuy", "nahui", "nahuj", "yebat", "jebat",
  "pidor", "pidar", "mudak", "gandon",
  // Polnisch
  "kurwa", "kurwy", "pierdol", "spierdalaj", "skurwy", "jebany", "jebac", "jebane",
  // Spanisch
  "mierda", "cabron", "pendejo", "gilipollas", "maricon", "hijueputa", "cojones", "hijo de puta", "hijoputa", "chingada", "chingado",
  // Italienisch
  "cazzo", "vaffanculo", "fanculo", "puttana", "minchia", "coglione", "porca madonna", "porco dio", "dio cane",
  // Französisch
  "putain", "connard", "connasse", "fils de pute", "salaud", "enfoire", "ta gueule", "nique ta", "ta mere la",
  // Portugiesisch
  "caralho", "filho da puta", "buceta",
  // Bosnisch/Kroatisch/Serbisch, Ungarisch, Rumänisch
  "jebem", "jebote", "jebiga", "picka materina", "bazmeg",
  // Niederländisch, Skandinavisch, Finnisch
  "klootzak", "godverdomme", "kuksuger", "vittu",
  // Griechisch, Hindi/Urdu, Farsi, Tagalog, Koreanisch, Chinesisch (lateinisch)
  "malaka", "gamoto", "chutiy", "madarchod", "bhenchod", "behenchod", "bhosdi", "koskesh", "putangina",
  "tangina", "gaesaekki", "gaesekki", "byeongsin", "caonima", "qifsha",
]

const BOUNDED = [
  // Deutsch / Bairisch
  "fick", "ficker", "hure", "nutte", "penner", "bastard", "idiot", "trottel", "spast", "pisser", "kacke",
  "scheisse", "scheise", "zefix", "grattler", "debil", "opfa", "behindi", "spasti", "mongo", "salope",
  // Englisch
  "shit", "shitty", "cunt", "twat", "prick", "bollocks", "slut", "whore", "retard", "fag", "pussy", "wtf",
  "stfu", "gtfo", "kys", "fck", "fuk", "fucc", "biatch", "moron", "dick head", "stupid",
  // Türkisch / Arabisch
  "sik", "sikik", "salak", "aq", "amk", "hdp", "anani", "ananin", "ibne", "kahpe", "gavat", "yarak", "ayri", "zebi",
  // Russisch / Polnisch / BKS / Ungarisch / Tschechisch / Rumänisch
  "suka", "cyka", "chuj", "huy", "khuy", "cipa", "dupek", "kurac", "govno", "sranje", "picka", "geci", "fasz",
  "picsa", "hovno", "gowno", "zmrd", "muie", "futu", "pula",
  // Spanisch / Italienisch / Französisch / Portugiesisch
  "puta", "puto", "joder", "chinga", "culero", "verga", "carajo", "stronzo", "stronza", "merda", "bastardo",
  "merde", "encule", "batard", "ntm", "porra", "foda", "fodase", "viado",
  // Niederländisch / Skandinavisch / Finnisch
  "kut", "tering", "kanker", "hoer", "fitta", "javla", "kuk", "faen", "perkele", "paska",
  // Hindi/Urdu, Farsi, Koreanisch, Chinesisch, Tagalog, Indonesisch, Albanisch
  "gaand", "harami", "jende", "shibal", "sibal", "ssibal", "tamade", "shabi", "gago", "bangsat", "kontol",
  "memek", "pidh",
]

// Andere Schriften: einfache Teilstring-Suche (nach Unicode-Normalisierung)
const NATIVE = [
  // Kyrillisch (Russisch, Ukrainisch, Serbisch)
  "бляд", "блят", "сука", "пизд", "хуй", "хуе", "хуё", "хуя", "ебат", "ебан", "ебал", "ёбан", "заеб", "мудак",
  "пидор", "пидар", "гандон", "нахуй", "шлюх", "курва", "јебем", "јебо", "пичка", "курац", "говно", "сранje",
  // Griechisch
  "μαλακ", "γαμω", "γαμώ", "πουτάν", "πουτανα",
  // Arabisch, Hebräisch
  "شرموط", "كس امك", "كسمك", "عرص", "منيوك", "قحبة", "يلعن", "زونה", "זונה", "כוס אמא", "מניאק",
  // Chinesisch, Japanisch, Koreanisch
  "傻逼", "傻b", "操你", "肏", "他妈的", "妈的", "妈逼", "草泥马", "王八蛋", "贱人", "婊子", "去死",
  "くそ", "クソ", "死ね", "ちんこ", "まんこ", "糞",
  "씨발", "시발", "ㅅㅂ", "병신", "ㅂㅅ", "개새끼", "좆", "존나", "미친놈", "꺼져",
  // Hindi (Devanagari), Thai
  "मादरचोद", "भेनचोद", "बहनचोद", "चूतिया", "भोसड", "रंडी", "गांड",
  "เหี้ย", "สัส", "ควย", "เย็ด",
  // Emoji: Mittelfinger
  "🖕",
]

// ---------------------------------------------------------------------------
// Normalisierung
// ---------------------------------------------------------------------------
const base = (t) => String(t ?? "").normalize("NFKC").toLowerCase().replace(INVISIBLE, "")

/** Für die Latein-Listen: Doppelgänger → lateinisch, Akzente weg, ß → ss */
export function normalizeLatin(text) {
  const t = [...base(text)].map((ch) => HOMO[ch] ?? ch).join("")
  return t.replace(/ß/g, "ss").normalize("NFD").replace(/\p{M}/gu, "").replace(/\s+/g, " ")
}

/** „f u c k“ / „a m k“ → einzelne Buchstaben mit Leerzeichen dazwischen zusammenziehen */
function joinSpacedLetters(t) {
  return t.replace(/(?:^|(?<=\s))(?:[\p{L}\d@$*#!|](?:[\s._\-*]+|$)){3,}/gu, (m) => m.replace(/[\s._\-*]+/g, "") + " ")
}

const ANY_RE = ANYWHERE.map((w) => ({ w, re: new RegExp(wordSource(w), "u") }))
const BOUNDED_RE = BOUNDED.map((w) => ({ w, re: new RegExp(`(?<![\\p{L}\\d])${wordSource(w)}${SUFFIX}(?![\\p{L}])`, "u") }))
const NATIVE_NORM = NATIVE.map((w) => ({ w, n: base(w).replace(/\s+/g, " ") }))

/**
 * Gibt das gefundene Schimpfwort (Listeneintrag) zurück oder null.
 * Mehrere Varianten des Textes werden geprüft: normalisiert und mit zusammengezogenen Einzelbuchstaben.
 */
export function findProfanity(text) {
  if (!text) return null
  const native = base(text).replace(/\s+/g, " ")
  for (const { w, n } of NATIVE_NORM) if (native.includes(n)) return w

  const latin = normalizeLatin(text)
  const variants = [latin, joinSpacedLetters(latin), latin.replace(/\s+/g, "")]
  for (const [i, v] of variants.entries()) {
    for (const { w, re } of ANY_RE) {
      // ohne Leerzeichen nur lange, eindeutige Wörter (sonst „Tisch Eis“ → „…scheis…“-Zufallstreffer)
      if (i === 2 && w.replace(/\s/g, "").length < 8) continue
      if (re.test(v)) return w
    }
    if (i === 2) continue
    for (const { w, re } of BOUNDED_RE) if (re.test(v)) return w
  }
  return null
}
