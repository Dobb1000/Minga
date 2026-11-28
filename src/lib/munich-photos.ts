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

/** Immer dasselbe Foto für dieselbe Nachricht */
export function munichPhoto(news: Pick<News, "id" | "category" | "title">): MunichPhoto {
  const list = NATUR_WORDS.test(news.title) ? NATUR : (BY_CATEGORY[news.category] ?? BY_CATEGORY.Politik);
  return list[hash(news.id) % list.length];
}

/** Liefert nur für Fakten mit klar passendem Motiv ein Foto. */
export function stadtwunderPhoto(fact: Pick<Stadtwunder, "id">): MunichPhoto | null {
  if (
    ["englischer-garten-groesse", "erholungsflaechen", "englischer-garten-spaziergang", "englischer-garten-viertel", "petuelpark"].includes(
      fact.id,
    )
  ) {
    return NATUR[hash(fact.id) % NATUR.length];
  }
  if (fact.id === "christkindlmarkt-2026" || fact.id === "rathaus-altstadt") {
    return BY_CATEGORY.Politik[0];
  }
  if (fact.id === "glockenspiel") {
    return BY_CATEGORY.Politik[1];
  }
  if (fact.id === "olympiapark") {
    return BY_CATEGORY.Sport[0];
  }
  return null;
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
