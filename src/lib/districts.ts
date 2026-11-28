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
