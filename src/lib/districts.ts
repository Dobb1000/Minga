export const DISTRICTS: { id: number; name: string; short: string }[] = [
  { id: 1, name: "Altstadt-Lehel", short: "Altstadt" },
  { id: 2, name: "Ludwigsvorstadt-Isarvorstadt", short: "Isarvorstadt" },
  { id: 3, name: "Maxvorstadt", short: "Maxvorstadt" },
  { id: 4, name: "Schwabing-West", short: "Schwabing-West" },
  { id: 5, name: "Au-Haidhausen", short: "Haidhausen" },
  { id: 6, name: "Sendling", short: "Sendling" },
  { id: 7, name: "Sendling-Westpark", short: "Westpark" },
  { id: 8, name: "Schwanthalerhöhe", short: "Westend" },
  { id: 9, name: "Neuhausen-Nymphenburg", short: "Neuhausen" },
  { id: 10, name: "Moosach", short: "Moosach" },
  { id: 11, name: "Milbertshofen-Am Hart", short: "Milbertshofen" },
  { id: 12, name: "Schwabing-Freimann", short: "Freimann" },
  { id: 13, name: "Bogenhausen", short: "Bogenhausen" },
  { id: 14, name: "Berg am Laim", short: "Berg am Laim" },
  { id: 15, name: "Trudering-Riem", short: "Trudering" },
  { id: 16, name: "Ramersdorf-Perlach", short: "Perlach" },
  { id: 17, name: "Obergiesing-Fasangarten", short: "Obergiesing" },
  { id: 18, name: "Untergiesing-Harlaching", short: "Untergiesing" },
  { id: 19, name: "Thalkirchen-Obersendling-Forstenried-Fürstenried-Solln", short: "Thalkirchen" },
  { id: 20, name: "Hadern", short: "Hadern" },
  { id: 21, name: "Pasing-Obermenzing", short: "Pasing" },
  { id: 22, name: "Aubing-Lochhausen-Langwied", short: "Aubing" },
  { id: 23, name: "Allach-Untermenzing", short: "Allach" },
  { id: 24, name: "Feldmoching-Hasenbergl", short: "Hasenbergl" },
  { id: 25, name: "Laim", short: "Laim" },
];

export function districtShort(id: number | null | undefined) {
  return DISTRICTS.find((d) => d.id === id)?.short ?? "München";
}

/** Ungefähre Mittelpunkte der Stadtbezirke (für „was ist in meiner Nähe“) */
const CENTERS: Record<number, [number, number]> = {
  1: [48.137, 11.582], 2: [48.13, 11.565], 3: [48.15, 11.57], 4: [48.165, 11.57], 5: [48.128, 11.595],
  6: [48.118, 11.545], 7: [48.115, 11.52], 8: [48.134, 11.537], 9: [48.155, 11.525], 10: [48.18, 11.51],
  11: [48.19, 11.57], 12: [48.18, 11.6], 13: [48.155, 11.625], 14: [48.125, 11.635], 15: [48.125, 11.68],
  16: [48.1, 11.64], 17: [48.105, 11.595], 18: [48.095, 11.575], 19: [48.085, 11.525], 20: [48.115, 11.48],
  21: [48.15, 11.46], 22: [48.155, 11.4], 23: [48.19, 11.465], 24: [48.21, 11.545], 25: [48.14, 11.5],
};

/** Entfernung zwischen zwei Bezirken in km (Luftlinie der Mittelpunkte), null wenn unbekannt */
export function districtDistanceKm(a: number | null | undefined, b: number | null | undefined) {
  const p = a ? CENTERS[a] : undefined;
  const q = b ? CENTERS[b] : undefined;
  if (!p || !q) return null;
  const dy = (p[0] - q[0]) * 111.2;
  const dx = (p[1] - q[1]) * 111.2 * Math.cos((p[0] * Math.PI) / 180);
  return Math.hypot(dx, dy);
}
