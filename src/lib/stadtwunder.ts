// „Stadtwunder des Tages“: Saisonales, Traditionen, Wissenswertes und Lokales aus dem Viertel.
// Jeder Eintrag nennt seine Quelle (muenchen.de, opendata.muenchen.de u. a.).
//
// Neue Einträge einfach unten ergänzen:
// - from/until (YYYY-MM-DD, jeweils inklusive) begrenzen, wann ein Eintrag erscheinen darf
// - districts = Stadtbezirk-IDs aus src/lib/districts.ts (nur für „Aus deinem Viertel“)

export type StadtwunderKind = "saisonal" | "tradition" | "wusstest" | "viertel";

export type Stadtwunder = {
  id: string;
  kind: StadtwunderKind;
  title: string;
  text: string;
  source: string;
  url: string;
  demo?: boolean;
  from?: string;
  until?: string;
  districts?: number[];
};

export const KIND_LABEL: Record<StadtwunderKind, string> = {
  saisonal: "Saisonal",
  tradition: "Tradition",
  wusstest: "Wusstest du?",
  viertel: "Aus deinem Viertel",
};

export const STADTWUNDER: Stadtwunder[] = [
  // ---------- Saisonal (Winter 2026/27) ----------
  {
    id: "christkindlmarkt-2026",
    kind: "saisonal",
    title: "Christkindlmarkt-Zeit am Marienplatz",
    text: "Bis Heiligabend gibt's rund um Marienplatz und Rindermarkt über 130 Standl mit Glühwein, gebrannten Mandeln und Christbaumschmuck. Den Christkindlmarkt gibt es seit dem 14. Jahrhundert, auf dem Marienplatz steht er seit 1972.",
    source: "muenchen.de",
    url: "https://www.muenchen.de/christkindlmarkt",
    from: "2026-11-20",
    until: "2026-12-24",
  },
  {
    id: "kripperlmarkt-2026",
    kind: "saisonal",
    title: "Krippen schauen am Alten Peter",
    text: "Beim Kripperlmarkt vor dem Alten Peter gibt's ganze Krippen, einzelne Figuren und alles fürs eigene Kripperl. Unbedingt anschauen: die großen orientalischen und alpenländischen Krippen.",
    source: "muenchen.de",
    url: "https://www.muenchen.de/veranstaltungen/muenchner-christkindlmarkt-marienplatz",
    from: "2026-11-20",
    until: "2026-12-24",
  },
  {
    id: "himmelswerkstatt-2026",
    kind: "saisonal",
    title: "Himmelswerkstatt für Kinder",
    text: "Bis zum 13. Dezember basteln Kinder von 6 bis 12 Jahren im Rathaus Weihnachtsdeko und Christbaumschmuck – verkleidet als kleine Engel.",
    source: "muenchen.de",
    url: "https://www.muenchen.de/christkindlmarkt",
    from: "2026-11-26",
    until: "2026-12-13",
  },
  {
    id: "krampuslauf-2026",
    kind: "saisonal",
    title: "Krampuslauf am Christkindlmarkt",
    text: "Am Sonntag, 13. Dezember, ziehen von 15 bis 17 Uhr die Krampusse über den Christkindlmarkt – laut, zottelig und nur ein bisschen gruselig.",
    source: "muenchen.de",
    url: "https://www.muenchen.de/christkindlmarkt",
    from: "2026-12-06",
    until: "2026-12-13",
  },
  {
    id: "adventsmusik-2026",
    kind: "saisonal",
    title: "Adventsmusik vom Rathausbalkon",
    text: "Zum Christkindlmarkt gehört traditionell die Adventsmusik vom Rathausbalkon. Einfach stehen bleiben und zuhören.",
    source: "muenchen.de",
    url: "https://www.muenchen.de/christkindlmarkt",
    from: "2026-11-29",
    until: "2026-12-24",
  },
  {
    id: "tollwood-winter-2026",
    kind: "saisonal",
    title: "Tollwood auf der Theresienwiese",
    text: "Beim Tollwood-Winterfestival gibt's Kunsthandwerk und Bio-Essen aus aller Welt. Der Zugang zum Markt der Ideen ist frei.",
    source: "muenchen.de",
    url: "https://www.muenchen.de/veranstaltungen/tollwood-winterfestival-2026",
    from: "2026-11-24",
    until: "2026-12-23",
  },
  {
    id: "tollwood-silvester-2026",
    kind: "saisonal",
    title: "Mitternachtswalzer auf der Theresienwiese",
    text: "An Silvester feiert Tollwood ab 19 Uhr auf der Theresienwiese ins neue Jahr – mit Livemusik und Mitternachtswalzer.",
    source: "muenchen.de",
    url: "https://www.muenchen.de/veranstaltungen/tollwood-winterfestival-2026",
    from: "2026-12-27",
    until: "2026-12-31",
  },
  {
    id: "eiszauber-2026",
    kind: "saisonal",
    title: "Schlittschuhlaufen am Stachus",
    text: "Beim Münchner Eiszauber drehst du auf rund 750 Quadratmetern Eis mitten in der Innenstadt deine Runden.",
    source: "muenchen.de",
    url: "https://www.muenchen.de/veranstaltungen/freizeit/weihnachtsmarkt-christkindlmarkt/muenchner-eiszauber",
    from: "2026-11-13",
    until: "2027-01-10",
  },

  // ---------- Tradition ----------
  {
    id: "glockenspiel",
    kind: "tradition",
    title: "Das Glockenspiel am Rathaus",
    text: "Täglich um 11 und 12 Uhr spielt das Glockenspiel im Rathausturm, von März bis Oktober auch um 17 Uhr. Die Figuren zeigen eine Fürstenhochzeit von 1568 und den Schäfflertanz – und die 43 Glocken laufen mit Solarstrom.",
    source: "muenchen.de",
    url: "https://www.muenchen.de/sehenswuerdigkeiten/glockenspiel",
  },
  {
    id: "schaefflertanz",
    kind: "tradition",
    title: "Der Schäfflertanz",
    text: "Nur alle sieben Jahre tanzen die Schäffler in rot-grünen Kostümen durch München – zuletzt Anfang 2026, das nächste Mal 2033. Der Tanz sollte einst in Zeiten der Pest die Menschen aufheitern.",
    source: "muenchen.de",
    url: "https://www.muenchen.de/veranstaltungen/kultur/schaefflertanz",
  },
  {
    id: "brotzeit",
    kind: "tradition",
    title: "Brotzeit mitbringen erlaubt",
    text: "Im echten Münchner Biergarten darfst du deine eigene Brotzeit mitbringen, nur die Getränke kaufst du vor Ort. Das geht auf eine Verordnung von König Max I. Joseph aus dem Jahr 1812 zurück.",
    source: "oktoberfest.de",
    url: "https://www.oktoberfest.de/magazin/essen-und-trinken/die-biergaerten-auf-der-wiesn-und-in-muenchen",
  },
  {
    id: "wiesn-hochzeit",
    kind: "tradition",
    title: "Die Wiesn begann mit einer Hochzeit",
    text: "Das erste Oktoberfest 1810 feierte die Hochzeit von Kronprinz Ludwig und Prinzessin Therese – daher hat die Theresienwiese ihren Namen.",
    source: "oktoberfest.de",
    url: "https://www.oktoberfest.de",
  },
  {
    id: "duernbraeu",
    kind: "tradition",
    title: "Ein Wirtshaus mit langer Geschichte",
    text: "Das Dürnbräu bezeichnet sich als älteste Gaststätte Münchens und führt seine eigene Geschichte bis ins Jahr 1487 zurück.",
    source: "Dürnbräu",
    url: "https://www.duernbraeu.de/",
  },

  // ---------- Wusstest du? ----------
  {
    id: "englischer-garten-groesse",
    kind: "wusstest",
    title: "Größer als der Central Park",
    text: "Mit rund 375 Hektar gehört der Englische Garten zu den größten innerstädtischen Parks der Welt – er ist sogar größer als der Central Park in New York.",
    source: "Bayerische Schlösserverwaltung",
    url: "https://schloesser.bayern.de/englisch/garden/objects/mu_engl.htm",
  },
  {
    id: "erholungsflaechen",
    kind: "wusstest",
    title: "Ganz schön grün",
    text: "München hat rund 4.810 Hektar Erholungsflächen – das sind 15,5 Prozent des Stadtgebiets zum Entspannen und Sporteln.",
    source: "stadt.muenchen.de",
    url: "https://stadt.muenchen.de/news/gruenflaechen.html",
  },
  {
    id: "raddauerzaehlstellen",
    kind: "wusstest",
    title: "Sensoren unter dem Asphalt",
    text: "An sechs Stellen in der Stadt zählt ein Sensor unter der Straße, wie viele Radlerinnen und Radler vorbeifahren. Die Daten sind für alle offen.",
    source: "opendata.muenchen.de",
    url: "https://opendata.muenchen.de/dataset/opendata_raddauerzaehlstellen",
  },
  {
    id: "englischer-garten-spaziergang",
    kind: "wusstest",
    title: "Ein Spaziergang nach Zeitbudget",
    text: "Für einen kurzen Spaziergang durch den Südteil des Englischen Gartens reichen etwa 1 bis 1,5 Stunden. Bis zum Kleinhesseloher See oder in den ruhigeren Nordteil solltest du 2 bis 3 Stunden einplanen.",
    source: "muenchen.de",
    url: "https://www.muenchen.de/sehenswuerdigkeiten/top-sehenswuerdigkeiten/englischer-garten",
  },

  // ---------- Aus deinem Viertel ----------
  {
    id: "rathaus-altstadt",
    kind: "viertel",
    title: "Jünger, als es aussieht",
    text: "Das Neue Rathaus am Marienplatz wirkt mittelalterlich, wurde aber erst zwischen 1867 und 1909 gebaut.",
    source: "muenchen.de",
    url: "https://www.muenchen.de/sehenswuerdigkeiten/marienplatz",
    districts: [1],
  },
  {
    id: "englischer-garten-viertel",
    kind: "viertel",
    title: "Einer der größten Stadtparks der Welt",
    text: "Monopteros, Chinesischer Turm und Japanisches Teehaus – der Englische Garten mit seinen Biergärten, Bächen und Wiesen liegt direkt vor deiner Tür.",
    source: "muenchen.de",
    url: "https://www.muenchen.de/sehenswuerdigkeiten/top-sehenswuerdigkeiten/englischer-garten",
    districts: [1, 12],
  },
  {
    id: "auer-dult",
    kind: "viertel",
    title: "Dult vor der Haustür",
    text: "Dreimal im Jahr ist Auer Dult am Mariahilfplatz – mit Marktstandln, Raritäten und Fahrgeschäften. Ihre Geschichte reicht bis 1310 zurück, sie ist damit älter als die meisten Münchner Stadtteile.",
    source: "muenchen.de",
    url: "https://www.muenchen.de/veranstaltungen/auer-dult/geschichte-der-auer-dult-muenchen-das-volksfest-damals-und-heute",
    districts: [5],
  },
  {
    id: "petuelpark",
    kind: "viertel",
    title: "Ein Park auf dem Mittleren Ring",
    text: "Der Petuelpark zwischen Schwabing-West und Milbertshofen liegt direkt über dem Mittleren Ring: 2004 wurde er auf dem Tunnel eröffnet.",
    source: "muenchen.travel",
    url: "https://www.muenchen.travel/artikel/sport-freizeit/alles-im-gruenen-bereich",
    districts: [4, 11],
  },
  {
    id: "olympiapark",
    kind: "viertel",
    title: "Olympia vor der Haustür",
    text: "Der Olympiapark wurde für die Olympischen Spiele 1972 gebaut. Heute gibt's dort Grünflächen, Sportanlagen und den Olympiasee.",
    source: "stadt.muenchen.de",
    url: "https://stadt.muenchen.de/news/gruenflaechen.html",
    districts: [11],
  },
  {
    id: "friedensengel",
    kind: "viertel",
    title: "Der Friedensengel",
    text: "Der 38 Meter hohe Friedensengel erinnert an 25 Jahre Frieden nach dem Deutsch-Französischen Krieg und wurde 1899 eingeweiht. Seine Terrasse ist einer der schönsten Aussichtspunkte der Stadt.",
    source: "muenchen.de",
    url: "https://www.muenchen.de/sehenswuerdigkeiten/aussichtspunkte/friedensengel",
    districts: [13],
  },
];

// Saisonales kommt an 2 von 5 Tagen zuerst, solange es welches gibt
const ROTATION: StadtwunderKind[] = ["tradition", "saisonal", "viertel", "saisonal", "wusstest"];

function isValid(s: Stadtwunder, today: string, districtId: number | null) {
  if (s.from && today < s.from) return false;
  if (s.until && today > s.until) return false;
  if (s.districts && (districtId === null || !s.districts.includes(districtId))) return false;
  return true;
}

/** Kleiner, stabiler Hash, damit alle am selben Tag dieselbe Reihenfolge sehen */
function hash(str: string) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return h >>> 0;
}

/**
 * Reihenfolge der Stadtwunder für einen Tag (YYYY-MM-DD).
 * Die Art des ersten Eintrags wechselt täglich (siehe ROTATION); fehlt eine Art
 * (z. B. kein Eintrag fürs eigene Viertel), kommt zuerst Saisonales dran.
 */
export function stadtwunderForDay(
  today: string,
  districtId: number | null,
  extras: readonly Stadtwunder[] = [],
): Stadtwunder[] {
  const dayNumber = Math.floor(Date.parse(`${today}T12:00:00Z`) / 86_400_000);
  const preferred = ROTATION[(dayNumber + 1) % ROTATION.length];
  const kinds: StadtwunderKind[] = ["saisonal", "viertel", "tradition", "wusstest"];
  const order = [preferred, ...kinds.filter((k) => k !== preferred)];

  const valid = [...STADTWUNDER, ...extras].filter((s) => isValid(s, today, districtId));
  const groups = order.map((k) =>
    valid.filter((s) => s.kind === k).sort((a, b) => hash(a.id + today) - hash(b.id + today)),
  );

  // Reihum aus allen Arten, damit „Noch ein Stadtwunder“ abwechslungsreich bleibt
  const result: Stadtwunder[] = [];
  for (let i = 0; i < Math.max(...groups.map((g) => g.length)); i++) {
    for (const g of groups) if (g[i]) result.push(g[i]);
  }
  return result;
}
