import type { Category, News } from "./types";
import type { Stadtwunder } from "./stadtwunder";

/**
 * Freie München-Fotos von Wikimedia Commons.
 * Nachrichten ohne eigenes Bild bekommen automatisch eins davon (nach Thema/Kategorie).
 * Wichtig: Die Lizenzen verlangen eine Fotografen-Angabe – siehe <NewsPhotoCredit />.
 */
export type MunichPhoto = { file: string; author: string; license: string };

/** Für Nachrichten über Bäume, Parks, Spielplätze … */
const NATUR: MunichPhoto[] = [
  { file: "20060416-Blick vom Monopteros.jpg", author: "Luidger", license: "CC BY-SA 3.0" },
  { file: "Englischer garten fg01.jpg", author: "Fritz Geller-Grimm", license: "CC BY-SA 2.5" },
];

const BY_CATEGORY: Record<Category, MunichPhoto[]> = {
  Politik: [
    { file: "Marienplatz.jpg", author: "Robert Theml", license: "CC BY-SA 3.0" },
    {
      file: "2019-11-16, Glockenspiel, Neues Münchner Rathaus, IMG 7463 edit Christoph Braun.jpg",
      author: "Christoph Braun",
      license: "CC0",
    },
  ],
  Kultur: [{ file: "München Nationaltheater Interior.jpg", author: "Andreas Praefcke", license: "CC BY 3.0" }],
  Sport: [{ file: "Olympiapark München.jpg", author: "Tobi 87", license: "CC BY-SA 4.0" }],
  Wissenschaft: [{ file: "Deutsches Museum München - 15368997934.jpg", author: "tm-md", license: "CC BY-SA 2.0" }],
};

const NATUR_WORDS = /baum|bäume|park|garten|grün|natur|spielplatz|isar|wiese|blume/i;
function hash(str: string) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = (h * 33) ^ str.charCodeAt(i);
  return h >>> 0;
}

const ph = (file: string, author: string, license: string): MunichPhoto => ({ file, author, license });

/**
 * Feste Motive für Nachrichten, deren Titel klar dazu passt (Reihenfolge = Vorrang).
 * Alle frei lizenziert auf Wikimedia Commons, Fotograf und Lizenz stehen dabei.
 */
const BY_TOPIC: [RegExp, MunichPhoto][] = [
  [/christbaum/i, ph("20211222 Neues Rathaus München.jpg", "Flocci Nivis", "CC BY 4.0")],
  [/christkindl|weihnachtsmarkt/i, ph("Marienplatz Christkindlmarkt, 2013.jpg", "Ashwin Chandrasekaran", "CC BY 2.0")],
  [/tollwood/i, ph("Eingang zum Wintertollwood Festival vom Ausgang der U-Bahn-Station Theresienwiese 2022-12-10.jpg", "Strubbl", "CC BY-SA 4.0")],
  [/lebenswert|lebensqualität/i, ph("Munich skyline.jpg", "Stefan Kühn", "CC BY-SA 3.0")],
  [/derby|amateure|1860|grünwalder/i, ph("Städtisches Stadion an der Grünwalder Straße.JPG", "M(e)ister Eiskalt", "CC BY-SA 3.0")],
  [/\bMRT\b/, ph("MRI-Philips.JPG", "Jan Ainali", "CC BY 3.0")],
  [/organ/i, ph("Organoid (NIH BioArt 399 - 633173).png", "NIAID / Ryan Kissinger", "Public Domain")],
  [/mistel/i, ph("Mistletoe with berries.jpg", "Schnobby", "CC BY-SA 3.0")],
  [/tram|straßenbahn/i, ph("Straßenbahn München Linie 18 Effnerplatz.jpg", "Frank Nowotny", "CC BY-SA 4.0")],
  [/feuerwehr/i, ph("Feuerwehr München Löschzug Hauptfeuerwehrhaus 215749.jpg", "H-stt", "CC BY-SA 4.0")],
  [/plätzchen|kekse/i, ph("Christmas cookies & decoration.jpg", "Till Westermayer", "CC BY-SA 2.0")],
  [/wildpferd|hellabrunn|tierpark|przewalski/i, ph("Przewalski-Urwildpferd Tierpark Hellabrunn-5.jpg", "Rufus46", "CC BY-SA 3.0")],
  [/freibad|hunde|dantebad/i, ph("Dantebad München.JPG", "Monacoporter", "CC BY-SA 4.0")],
  [/raumfahrt|campus/i, ph("Garching, Eberhard-von-Kuenheim-Bau, 2.jpeg", "Renardo la vulpo", "CC BY-SA 4.0")],
  [/\bTUM\b/, ph("TU München GO-1.jpg", "Gras-Ober", "CC BY-SA 3.0")],
  [/\bbusse?\b/i, ph("Ebusco Stadtbus der MVG (Münchner Verkehrsgesellschaft) am Münchner Ostbahnhof, Dezember 2021.jpg", "JerryLeeBY", "CC BY-SA 4.0")],
  [/herz|klinik/i, ph("LMU-Klinikum Grosshadern in München.jpg", "Guido Radig", "CC BY 3.0")],
  [/terra x|archäolog|geschichte/i, ph("Archäologische Staatssammlung München 8.jpg", "Edelmauswaldgeist", "CC0")],
  [/quant/i, ph("MPQ 20151021 01.jpg", "Qdynamics", "CC0")],
  [/humor|kabarett|polt/i, ph("LMU Lichthof 2025 quer.jpg", "Frupa", "CC BY-SA 4.0")],
  [/\bLMU\b/, ph("Geschwister-Scholl-Platz LMU.jpg", "Wikiolo", "CC BY-SA 3.0")],
  [/wohnung|wohnraum|leerstand/i, ph("München-Maxvorstadt Richard-Wagner-Straße 13 729.jpg", "GFreihalter", "CC BY-SA 3.0")],
  [/rathaus|ehrenbürger|stadtrat|bürgermeister/i, BY_CATEGORY.Politik[1]],
  [/marienplatz/i, BY_CATEGORY.Politik[0]],
  [/olympia/i, BY_CATEGORY.Sport[0]],
  [/museum|forsch|labor/i, BY_CATEGORY.Wissenschaft[0]],
  [/theater|oper|konzert|bühne/i, BY_CATEGORY.Kultur[0]],
  [NATUR_WORDS, NATUR[0]],
];

/** Welche Fotos für eine Nachricht passen, das beste zuerst */
function candidates(news: Pick<News, "category" | "title">): MunichPhoto[] {
  const list: MunichPhoto[] = [];
  for (const [re, p] of BY_TOPIC) if (re.test(news.title)) list.push(p);
  if (NATUR_WORDS.test(news.title)) list.push(...NATUR);
  list.push(...(BY_CATEGORY[news.category] ?? []));
  // Marienplatz und Glockenspiel passen als „München allgemein“ zu allem
  list.push(...BY_CATEGORY.Politik);
  return [...new Set(list)];
}

/**
 * Jedes Foto nur einmal pro Nachrichtenliste: die neuesten Nachrichten bekommen
 * zuerst ein passendes Foto, wer keins mehr abbekommt, kriegt eine farbige Grafik.
 */
const assigned = new Map<string, MunichPhoto | null>();
export function assignPhotos(list: Pick<News, "id" | "category" | "title" | "image_url">[]) {
  assigned.clear();
  const used = new Set<MunichPhoto>();
  // erst die Nachrichten mit klar passendem Motiv, damit die ihr Foto sicher bekommen
  const withTopic = list.filter((n) => !n.image_url && BY_TOPIC.some(([re]) => re.test(n.title)));
  const rest = list.filter((n) => !n.image_url && !withTopic.includes(n));
  for (const n of [...withTopic, ...rest]) {
    const p = candidates(n).find((c) => !used.has(c)) ?? null;
    if (p) used.add(p);
    assigned.set(n.id, p);
  }
}

/** Foto für eine Nachricht (null = keins frei, dann Grafik) */
export function munichPhoto(news: Pick<News, "id" | "category" | "title">): MunichPhoto | null {
  if (assigned.has(news.id)) return assigned.get(news.id) ?? null;
  const list = NATUR_WORDS.test(news.title) ? NATUR : (BY_CATEGORY[news.category] ?? BY_CATEGORY.Politik);
  return list[hash(news.id) % list.length];
}

/** Liefert nur für Fakten mit klar passendem Motiv ein Foto. */
const STADTWUNDER_PHOTOS: Record<string, MunichPhoto[]> = {
  "christkindlmarkt-2026": [BY_CATEGORY.Politik[0]],
  "kripperlmarkt-2026": [BY_CATEGORY.Politik[1]],
  "himmelswerkstatt-2026": [ph("20211222 Neues Rathaus München.jpg", "Flocci Nivis", "CC BY 4.0")],
  "krampuslauf-2026": [ph("Marienplatz Christkindlmarkt, 2013.jpg", "Ashwin Chandrasekaran", "CC BY 2.0")],
  "adventsmusik-2026": [BY_CATEGORY.Politik[1]],
  "tollwood-winter-2026": [ph("Eingang zum Wintertollwood Festival vom Ausgang der U-Bahn-Station Theresienwiese 2022-12-10.jpg", "Strubbl", "CC BY-SA 4.0")],
  "tollwood-silvester-2026": [ph("Eingang zum Wintertollwood Festival vom Ausgang der U-Bahn-Station Theresienwiese 2022-12-10.jpg", "Strubbl", "CC BY-SA 4.0")],
  glockenspiel: [BY_CATEGORY.Politik[1]],
  schaefflertanz: [BY_CATEGORY.Politik[1]],
  wiesn: [ph("Eingang zum Wintertollwood Festival vom Ausgang der U-Bahn-Station Theresienwiese 2022-12-10.jpg", "Strubbl", "CC BY-SA 4.0")],
  "wiesn-hochzeit": [ph("Eingang zum Wintertollwood Festival vom Ausgang der U-Bahn-Station Theresienwiese 2022-12-10.jpg", "Strubbl", "CC BY-SA 4.0")],
  "englischer-garten-groesse": [NATUR[0], NATUR[1]],
  erholungsflaechen: [NATUR[0], NATUR[1]],
  "englischer-garten-spaziergang": [NATUR[1], NATUR[0]],
  raddauerzaehlstellen: [ph("Straßenbahn München Linie 18 Effnerplatz.jpg", "Frank Nowotny", "CC BY-SA 4.0")],
  "rathaus-altstadt": [BY_CATEGORY.Politik[0]],
  "englischer-garten-viertel": [NATUR[1], NATUR[0]],
  petuelpark: [NATUR[0], NATUR[1]],
  olympiapark: [BY_CATEGORY.Sport[0]],
  "data-radverkehr": [ph("Straßenbahn München Linie 18 Effnerplatz.jpg", "Frank Nowotny", "CC BY-SA 4.0")],
  "data-isar": [NATUR[0]],
  "data-spielplaetze": [NATUR[1], NATUR[0]],
};

const stadtwunderAssigned = new Map<string, MunichPhoto | null>();

export function assignStadtwunderPhotos(list: Pick<Stadtwunder, "id">[]) {
  stadtwunderAssigned.clear();
  const used = new Set<MunichPhoto>();

  for (const fact of list) {
    const candidates = STADTWUNDER_PHOTOS[fact.id] ?? [];
    const photo = candidates.find((candidate) => !used.has(candidate)) ?? null;
    if (photo) used.add(photo);
    stadtwunderAssigned.set(fact.id, photo);
  }
}

/** Liefert nur für passende Stadtwunder ein Foto und berücksichtigt eine vorab zugewiesene Liste. */
export function stadtwunderPhoto(fact: Pick<Stadtwunder, "id">): MunichPhoto | null {
  if (stadtwunderAssigned.has(fact.id)) return stadtwunderAssigned.get(fact.id) ?? null;
  const candidates = STADTWUNDER_PHOTOS[fact.id] ?? [];
  return candidates[hash(fact.id) % Math.max(candidates.length, 1)] ?? null;
}

const commonsName = (p: MunichPhoto) => encodeURIComponent(p.file.replaceAll(" ", "_"));

/** Verkleinerte Version direkt von Wikimedia */
export function photoUrl(p: MunichPhoto, width: number) {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${commonsName(p)}?width=${width}`;
}

/** Seite mit Fotograf und Lizenz */
export function photoPage(p: MunichPhoto) {
  return `https://commons.wikimedia.org/wiki/File:${commonsName(p)}`;
}
