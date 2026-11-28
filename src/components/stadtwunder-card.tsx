"use client";

import { useEffect, useMemo, useState } from "react";
import { markDone } from "@/components/daily-progress";
import { useDistrict } from "@/components/district-provider";
import { IconExternal } from "@/components/icons";
import { districtShort } from "@/lib/districts";
import { assignStadtwunderPhotos, photoPage, photoUrl, stadtwunderPhoto, type MunichPhoto } from "@/lib/munich-photos";
import { KIND_LABEL, stadtwunderForDay, type Stadtwunder, type StadtwunderKind } from "@/lib/stadtwunder";
import type { WunderData } from "@/lib/types";
import { fmt, todayMunich } from "@/lib/utils";

/** Ein Symbol pro Art, im Stil von components/icons.tsx */
function KindIcon({ kind }: { kind: StadtwunderKind }) {
  const props = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (kind) {
    case "saisonal": // Schneeflocke
      return (
        <svg {...props}>
          <path d="M12 2v20M4.9 7l14.2 10M4.9 17L19.1 7" />
          <path d="M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5" />
        </svg>
      );
    case "tradition": // Glocke
      return (
        <svg {...props}>
          <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" />
          <path d="M10 21a2 2 0 0 0 4 0" />
        </svg>
      );
    case "wusstest": // Glühbirne
      return (
        <svg {...props}>
          <path d="M9 18h6M10 21h4" />
          <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" />
        </svg>
      );
    case "viertel": // Ort mit Herz
      return (
        <svg {...props}>
          <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
          <path d="M12 13s-2.5-1.6-2.5-3.2a1.3 1.3 0 0 1 2.5-.5 1.3 1.3 0 0 1 2.5.5C14.5 11.4 12 13 12 13z" />
        </svg>
      );
  }
}

function StadtwunderImage({ photo }: { photo: MunichPhoto }) {
  const [failed, setFailed] = useState(false);

  if (failed) return null;

  return (
    <div className="relative h-36 bg-[#E3ECFA]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photoUrl(photo, 720)}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className="absolute inset-0 size-full object-cover"
      />
    </div>
  );
}

type StadtwunderCardProps = Partial<Pick<WunderData, "babyNames" | "rad" | "isar" | "freizeit">> & {
  playgroundCount?: number;
};

export function StadtwunderCard({ babyNames, rad, isar, freizeit, playgroundCount }: StadtwunderCardProps) {
  const { districtId } = useDistrict();
  const [today, setToday] = useState(todayMunich);

  useEffect(() => {
    const updateDay = () => {
      const currentDay = todayMunich();
      setToday((day) => (day === currentDay ? day : currentDay));
    };
    const timer = window.setInterval(updateDay, 60_000);
    window.addEventListener("focus", updateDay);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", updateDay);
    };
  }, []);

  const extras = useMemo(() => {
    const facts: Stadtwunder[] = [];
    if (babyNames) {
      facts.push({
        id: `baby-names-${babyNames.year}`,
        kind: "wusstest" as const,
        title: "Die beliebtesten Vornamen Münchens",
        text: `Im Datenjahr ${babyNames.year} waren ${babyNames.girls.name} (${babyNames.girls.count}) bei Mädchen und ${babyNames.boys.name} (${babyNames.boys.count}) bei Jungen die häufigsten Vornamen unter Münchner Nulljährigen. Gezählt werden Kinder mit Hauptwohnsitz München, nicht zwingend Geburten in München.`,
        source: "opendata.muenchen.de",
        url: "https://opendata.muenchen.de/dataset/vornamen-von-neugeborenen",
        demo: !babyNames.live,
      });
    }

    if (rad) {
      const count = Object.values(rad.stations).flat().reduce((sum, value) => sum + value, 0);
      if (count > 0) {
        facts.push({
          id: "data-radverkehr",
          kind: "wusstest",
          title: "Radverkehr an den Zählstellen",
          text: `${fmt(count)} Radfahrten wurden an den erfassten Zählstellen in der veröffentlichten Woche ${rad.period} gezählt.`,
          source: "opendata.muenchen.de",
          url: "https://opendata.muenchen.de/dataset/opendata_raddauerzaehlstellen",
          demo: !rad.live,
        });
      }
    }

    if (isar) {
      const temperature = isar.temps.at(-1);
      if (temperature !== undefined) {
        facts.push({
          id: "data-isar",
          kind: "wusstest",
          title: "Wassertemperatur der Isar",
          text: `Der angezeigte letzte Wert beträgt ${temperature.toLocaleString("de-DE")} °C.`,
          source: "Gewässerkundlicher Dienst Bayern",
          url: "https://www.gkd.bayern.de/de/fluesse/wassertemperatur",
          demo: !isar.live,
        });
      }
    }

    if (playgroundCount !== undefined) {
      facts.push({
        id: "data-spielplaetze",
        kind: "wusstest",
        title: `Spielplätze in ${districtShort(districtId)}`,
        text: `Für dieses Viertel sind ${fmt(playgroundCount)} öffentliche Spielplätze eingetragen.`,
        source: "opendata.muenchen.de",
        url: "https://opendata.muenchen.de/dataset/oeffentliche-spielplaetze-muenchen",
        demo: true,
      });
    }

    if (freizeit) {
      for (const item of freizeit) {
        facts.push({
          id: `data-freizeit-${item.name}`,
          kind: "wusstest",
          title: `Besuche: ${item.name}`,
          text: `Der angezeigte Monatswert liegt bei ${fmt(item.value)} Besuchen (${item.trend > 0 ? "+" : ""}${item.trend} % zum Vorjahresmonat).`,
          source: "opendata.muenchen.de",
          url: "https://opendata.muenchen.de/dataset/monatszahlen-freizeit",
          demo: true,
        });
      }
    }

    return facts;
  }, [babyNames, rad, isar, playgroundCount, districtId, freizeit]);
  const list = useMemo(() => stadtwunderForDay(today, districtId, extras), [today, districtId, extras]);
  const dailyFacts = useMemo(() => {
    const facts = list.slice(0, 5);
    assignStadtwunderPhotos(facts);
    return facts;
  }, [list]);

  // Tagesfortschritt: Stadtwunder des Tages entdeckt
  useEffect(() => markDone("fact"), []);

  if (!dailyFacts.length) return null;

  return (
    <section className="flex flex-col gap-3" aria-labelledby="stadtwunder-titel">
      <h2 id="stadtwunder-titel" className="px-1 font-display text-xl font-extrabold">
        Fakten & Tipps aus München
      </h2>
      {dailyFacts.map((fact) => {
        const chip = fact.kind === "viertel" ? `Aus ${districtShort(districtId)}` : KIND_LABEL[fact.kind];
        const photo = stadtwunderPhoto(fact);
        return (
          <article key={fact.id} className="overflow-hidden rounded-3xl bg-white">
            {photo && <StadtwunderImage photo={photo} />}
            <div className="flex flex-col gap-2 px-4 pt-3 pb-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-[#E3ECFA] text-[#1D5FBF]">
                    <KindIcon kind={fact.kind} />
                  </span>
                  <span className="label-caps text-[#1D5FBF]">{chip}</span>
                </div>
                {fact.demo && (
                  <span className="shrink-0 rounded-full bg-[#FFF6D6] px-2.5 py-1 text-[11px] font-semibold text-[#8A5A00]">
                    Demo-Wert
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <h3 className="font-display text-lg leading-tight font-extrabold">{fact.title}</h3>
                <p className="text-sm leading-relaxed">{fact.text}</p>
              </div>

              <a
                href={fact.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-9 items-center gap-1.5 self-start text-[13px] font-semibold text-[#1D5FBF] underline-offset-2 hover:underline"
              >
                Quelle: {fact.source}
                <IconExternal />
              </a>
              {photo && (
                <p className="text-[11px] text-[#555B66]">
                  Bild:{" "}
                  <a
                    href={photoPage(photo)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2"
                  >
                    {photo.author}, {photo.license}, Wikimedia Commons
                  </a>
                </p>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
