import type { WunderData } from "@/lib/types";

// Stadtwunder-Daten: live, wo möglich – sonst Demo-Werte (wird im UI gekennzeichnet).
// Quellen & Endpunkte: Design/Projektinfo.md, Abschnitt 5

const LAT = 48.137;
const LON = 11.575;
const RAD_RESOURCE = "1c67f607-b14d-4f1d-a0d0-003dcb60f7a1"; // Raddauerzählstellen – Tageswerte
const BABY_NAMES_PACKAGE = "vornamen-von-neugeborenen";
const DAY_SHORT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const OPEN_DATA_API = "https://opendata.muenchen.de/api/3/action";

const DEMO: WunderData = {
  weather: { temp: 6, live: false },
  sun: { sunrise: "07:42", sunset: "16:22", daylight: "8 h 40", progress: 0.55, live: false },
  rad: {
    stations: {
      Erhardtstraße: [6120, 6480, 5890, 7010, 7390, 4210, 3980],
      Arnulfstraße: [5230, 5410, 5020, 5880, 6120, 3650, 3340],
      Hirschgarten: [2890, 3010, 2760, 3240, 3510, 2980, 3120],
      Olympiapark: [1840, 1910, 1780, 2050, 2200, 2610, 2870],
      Margaretenstraße: [3010, 3150, 2950, 3320, 3480, 2010, 1860],
      "Bad-Kreuther-Str.": [1520, 1580, 1490, 1670, 1720, 1940, 2080],
    },
    days: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
    sunny: [false, true, false, true, true, false, true],
    period: "letzte Woche",
    live: false,
  },
  babyNames: {
    year: 2025,
    boys: { name: "Felix", count: 89 },
    girls: { name: "Emma", count: 81 },
    live: false,
  },
  isar: { temps: [7.4, 7.2, 7.1, 6.9, 6.8, 6.6, 6.4], live: false },
  freizeit: [
    { name: "Tierpark Hellabrunn", value: 148000, trend: 9 },
    { name: "Städtische Museen", value: 96000, trend: 4 },
    { name: "Hallenbäder", value: 212000, trend: -2 },
  ],
};

async function getJson(url: string, revalidate: number) {
  const res = await fetch(url, { next: { revalidate }, signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

const hhmm = (iso: string) => iso.slice(11, 16);

async function loadSunAndWeather(): Promise<Pick<WunderData, "sun" | "weather">> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}` +
    `&daily=sunrise,sunset,daylight_duration&current=temperature_2m&timezone=Europe%2FBerlin&forecast_days=1`;
  const j = await getJson(url, 900);
  const sunrise: string = j.daily.sunrise[0];
  const sunset: string = j.daily.sunset[0];
  const secs: number = j.daily.daylight_duration[0];

  // Sonnenstand: Anteil des Tageslichts, der schon vorbei ist (lokale Münchner Zeit)
  const nowLocal = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Berlin",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
  const toMin = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  const rise = toMin(hhmm(sunrise));
  const set = toMin(hhmm(sunset));
  const progress = Math.min(1, Math.max(0, (toMin(nowLocal) - rise) / (set - rise)));

  return {
    sun: {
      sunrise: hhmm(sunrise),
      sunset: hhmm(sunset),
      daylight: `${Math.floor(secs / 3600)} h ${String(Math.round((secs % 3600) / 60)).padStart(2, "0")}`,
      progress,
      live: true,
    },
    weather: { temp: Math.round(j.current.temperature_2m), live: true },
  };
}

// Feldnamen laut Datensatz (nicht live getestet!) – bei Abweichung greift der Demo-Fallback
async function loadRad(): Promise<WunderData["rad"]> {
  const url = `https://opendata.muenchen.de/api/3/action/datastore_search?resource_id=${RAD_RESOURCE}&limit=500&sort=datum%20desc`;
  const j = await getJson(url, 60 * 60 * 6);
  const records: Record<string, unknown>[] = j?.result?.records ?? [];
  if (!records.length) throw new Error("keine Raddaten");

  const byStation: Record<string, Map<string, number>> = {};
  const sunByDate = new Map<string, boolean>();
  for (const r of records) {
    const station = String(r.zaehlstelle ?? "").trim();
    const date = String(r.datum ?? "").slice(0, 10);
    const total = Number(r.gesamt);
    if (!station || !date || !Number.isFinite(total)) continue;
    (byStation[station] ??= new Map()).set(date, total);
    const sonne = Number(r.sonnenstunden);
    if (Number.isFinite(sonne)) sunByDate.set(date, sonne >= 3);
  }

  const dates = [...new Set(Object.values(byStation).flatMap((m) => [...m.keys()]))].sort().slice(-7);
  if (dates.length < 7) throw new Error("zu wenige Tage");

  const stations: Record<string, number[]> = {};
  for (const [name, m] of Object.entries(byStation)) {
    const label = name.charAt(0).toUpperCase() + name.slice(1);
    stations[label] = dates.map((d) => m.get(d) ?? 0);
  }

  const first = new Date(dates[0]);
  const last = new Date(dates[6]);
  const f = (d: Date) => d.toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });

  return {
    stations,
    days: dates.map((d) => DAY_SHORT[new Date(d).getDay()]),
    sunny: dates.map((d) => sunByDate.get(d) ?? false),
    period: `${f(first)}–${f(last)}`,
    live: true,
  };
}

async function loadBabyNames(): Promise<WunderData["babyNames"]> {
  const packageResponse = await getJson(
    `${OPEN_DATA_API}/package_show?id=${BABY_NAMES_PACKAGE}`,
    60 * 60 * 24,
  );
  const resources: { id?: string; name?: string; format?: string }[] = packageResponse?.result?.resources ?? [];
  const resource = resources
    .map((item) => ({ ...item, year: Number(item.name?.match(/\d{4}/)?.[0]) }))
    .filter((item) => item.id && item.year && item.format?.toLowerCase() === "csv")
    .sort((a, b) => b.year - a.year)[0];
  if (!resource?.id) throw new Error("kein aktueller Vornamen-Datensatz");

  const url = `${OPEN_DATA_API}/datastore_search?resource_id=${encodeURIComponent(resource.id)}&limit=500`;
  const response = await getJson(url, 60 * 60 * 24);
  const records: { vorname?: string; anzahl?: string | number; geschlecht?: string }[] =
    response?.result?.records ?? [];
  const leaders: Record<"m" | "w", { name: string; count: number } | null> = { m: null, w: null };

  for (const record of records) {
    const gender = record.geschlecht;
    if (gender !== "m" && gender !== "w") continue;
    const count = Number(record.anzahl);
    if (!record.vorname || !Number.isFinite(count)) continue;
    if (!leaders[gender] || count > leaders[gender].count) {
      leaders[gender] = { name: record.vorname, count };
    }
  }

  const boys = leaders.m;
  const girls = leaders.w;
  if (!boys || !girls) throw new Error(`unvollständige Vornamen-Daten für ${resource.year}`);
  return { year: resource.year, boys, girls, live: true };
}

export async function GET() {
  const [sw, rad, babyNames] = await Promise.allSettled([loadSunAndWeather(), loadRad(), loadBabyNames()]);

  const data: WunderData = {
    ...DEMO,
    ...(sw.status === "fulfilled" ? sw.value : {}),
    rad: rad.status === "fulfilled" ? rad.value : DEMO.rad,
    babyNames: babyNames.status === "fulfilled" ? babyNames.value : DEMO.babyNames,
  };

  if (sw.status === "rejected") console.warn("[wunder] Open-Meteo:", sw.reason);
  if (rad.status === "rejected") console.warn("[wunder] Raddaten → Demo:", String(rad.reason));
  if (babyNames.status === "rejected") console.warn("[wunder] Vornamen → letzter Datenstand:", String(babyNames.reason));

  return Response.json(data, { headers: { "Cache-Control": "s-maxage=900, stale-while-revalidate=3600" } });
}
