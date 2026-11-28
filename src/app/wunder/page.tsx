"use client";

import { useState } from "react";
import { useDistrict } from "@/components/district-provider";
import { IconBike, IconCloud, IconPlace, IconStar, IconSun } from "@/components/icons";
import { StadtwunderCard } from "@/components/stadtwunder-card";
import { SunArcLarge } from "@/components/sun-arc";
import { districtShort } from "@/lib/districts";
import type { WunderData } from "@/lib/types";
import { useWunder } from "@/lib/use-wunder";
import { fmt } from "@/lib/utils";

const DAY_LONG: Record<string, string> = {
  Mo: "Montag", Di: "Dienstag", Mi: "Mittwoch", Do: "Donnerstag", Fr: "Freitag", Sa: "Samstag", So: "Sonntag",
};

// TODO: echte Werte aus „Öffentliche Spielplätze München“ (845ce3bd-…) pro Stadtbezirk
const SPIELPLAETZE_DEMO: Record<number, number> = { 4: 38, 3: 41, 5: 47, 17: 33 };

export default function WunderPage() {
  const data = useWunder();
  const { districtId } = useDistrict();

  if (!data) {
    return (
      <div className="flex flex-col gap-3.5">
        <Title />
        <StadtwunderCard />
        <div className="h-[260px] animate-pulse rounded-3xl bg-[#17396E]/30" />
        <div className="h-[300px] animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  const spielplaetze = districtId ? SPIELPLAETZE_DEMO[districtId] : undefined;

  return (
    <div className="flex flex-col gap-3.5">
      <Title />
      <StadtwunderCard />

      {/* Himmel über München */}
      <section className="flex flex-col gap-2.5 rounded-3xl bg-[#17396E] p-[18px] text-white">
        <div className="flex items-center justify-between">
          <span className="label-caps text-[#BFD3F2]">Himmel über München</span>
          <LiveBadge live={data.sun.live} dark />
        </div>
        <SunArcLarge
          progress={data.sun.progress}
          label={`Sonnenbogen: Aufgang ${data.sun.sunrise}, Untergang ${data.sun.sunset}`}
        />
        <div className="-mt-1.5 flex justify-between">
          <Stat label="Aufgang" value={data.sun.sunrise} />
          <Stat label="Tageslicht" value={data.sun.daylight} center />
          <Stat label="Untergang" value={data.sun.sunset} right />
        </div>
        <div className="flex items-center gap-2 rounded-[14px] bg-white/10 px-3 py-2.5 text-sm">
          <IconPlace /> Bester Platz zum Sonnenuntergang: <strong>Monopteros</strong>
        </div>
      </section>

      <Rad rad={data.rad} />

      <div className="grid grid-cols-2 gap-3">
        <Isar temps={data.isar.temps} live={data.isar.live} />
        <section className="flex flex-col gap-2 rounded-3xl bg-white p-4">
          <span className="label-caps text-[#5B3FD1]">Spielplätze</span>
          <span className="font-display text-[28px] font-extrabold">{spielplaetze ?? "–"}</span>
          <svg width="100%" height="48" viewBox="0 0 140 48" role="img" aria-label="Kleine Karte mit Spielplätzen im Viertel">
            <rect x="0" y="0" width="140" height="48" rx="10" fill="#EFEBFF" />
            <path d="M0 30 C40 22 80 40 140 26" stroke="#FFFFFF" strokeWidth="4" fill="none" />
            <path d="M52 0 L60 48" stroke="#FFFFFF" strokeWidth="4" />
            {[[22, 14], [38, 36], [86, 12], [104, 38], [124, 16]].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="#5B3FD1" />
            ))}
            <circle cx="70" cy="26" r="6" fill="#FFC81E" stroke="#15161A" strokeWidth="2" />
          </svg>
          <span className="text-xs text-[#555B66]">in {districtShort(districtId)}</span>
        </section>
      </div>

      <Freizeit items={data.freizeit} />

      <div className="flex flex-wrap justify-center gap-1.5 px-1 pt-0.5 pb-1">
        {["Open-Meteo", "Raddauerzählstellen", "GKD Bayern", "Spielplätze", "Monatszahlen Freizeit"].map((s) => (
          <span key={s} className="rounded-full bg-[#E7EAEF] px-2.5 py-1 text-[11px] text-[#555B66]">{s}</span>
        ))}
        {/* Isar, Spielplätze und Freizeit sind noch Demo-Werte */}
        {<span className="rounded-full bg-[#FFF6D6] px-2.5 py-1 text-[11px] text-[#8A5A00]">teils Demo-Werte</span>}
      </div>
      <p className="px-2 pb-2 text-center text-[11px] text-[#555B66]">
        Daten: Landeshauptstadt München, Datenlizenz Deutschland – Namensnennung 2.0
      </p>
    </div>
  );
}

function Title() {
  return (
    <div className="px-1 pt-1">
      <h1 className="font-display text-[28px] font-extrabold">Stadtwunder</h1>
      <div className="mt-0.5 text-sm text-[#555B66]">München in Zahlen, die gute Laune machen</div>
    </div>
  );
}

function LiveBadge({ live, dark }: { live: boolean; dark?: boolean }) {
  return (
    <span
      className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${dark ? "bg-white/15" : "bg-[#F3F5F8] text-[#555B66]"}`}
    >
      <span className="size-[7px] rounded-full" style={{ background: live ? "#7EE2A8" : "#E0A800" }} />
      {live ? "live" : "Demo"}
    </span>
  );
}

function Stat({ label, value, center, right }: { label: string; value: string; center?: boolean; right?: boolean }) {
  return (
    <div className={center ? "text-center" : right ? "text-right" : ""}>
      <div className="text-xs text-[#BFD3F2]">{label}</div>
      <div className="font-display text-[22px] font-extrabold">{value}</div>
    </div>
  );
}

function Rad({ rad }: { rad: WunderData["rad"] }) {
  const names = Object.keys(rad.stations);
  const [station, setStation] = useState(names[0]);
  const vals = rad.stations[station] ?? rad.stations[names[0]] ?? [];
  const max = Math.max(1, ...vals);
  const best = vals.indexOf(max);

  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-white p-[18px]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-[#E3ECFA] text-[#1D5FBF]">
            <IconBike />
          </span>
          <span className="label-caps text-[#1D5FBF]">Radverkehr</span>
        </div>
        <span className="flex items-center gap-2">
          <span className="text-xs text-[#555B66]">{rad.period}</span>
          {!rad.live && <LiveBadge live={false} />}
        </span>
      </div>
      <div className="no-scrollbar -mx-[18px] flex gap-1.5 overflow-x-auto px-[18px] pb-0.5">
        {names.map((k) => {
          const on = k === station;
          return (
            <button
              key={k}
              onClick={() => setStation(k)}
              className={`min-h-9 shrink-0 rounded-full border px-3 text-[13px] font-semibold ${
                on ? "border-[#15161A] bg-[#15161A] text-white" : "border-[#D5DAE1] bg-white"
              }`}
            >
              {k}
            </button>
          );
        })}
      </div>
      <div className="flex items-baseline gap-2">
        <span className="font-display text-[34px] font-extrabold">{fmt(vals.reduce((a, b) => a + b, 0))}</span>
        <span className="text-sm text-[#555B66]">Radfahrten in 7 Tagen</span>
      </div>
      <div
        className="flex h-[120px] items-end gap-2"
        role="img"
        aria-label={`Radfahrten pro Tag an der Zählstelle ${station}, höchster Wert am ${DAY_LONG[rad.days[best]] ?? ""}`}
      >
        {vals.map((v, i) => (
          <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span className="text-[11px] font-bold">{i === best ? `${(Math.round(v / 100) / 10).toLocaleString("de-DE")}k` : ""}</span>
            <span
              className="block w-full rounded-lg"
              style={{ height: `${(v / max) * 78}%`, background: i === best ? "#FFC81E" : "var(--minga-bar-strong)" }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        {rad.days.map((d, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1 text-xs text-[#555B66]">
            {rad.sunny[i] ? <IconSun size={16} /> : <IconCloud />}
            {d}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 rounded-[14px] bg-[#FFF6D6] px-3 py-2.5 text-sm leading-snug">
        <IconStar />
        <span>
          Rekordtag: {DAY_LONG[rad.days[best]] ?? rad.days[best]} mit {fmt(max)} Radfahrten
          {rad.sunny[best] ? " – bei Sonne." : "."}
        </span>
      </div>
    </section>
  );
}

function Isar({ temps, live }: { temps: number[]; live: boolean }) {
  const lo = Math.min(...temps) - 0.2;
  const hi = Math.max(...temps) + 0.2;
  const x = (i: number) => 6 + i * (128 / (temps.length - 1));
  const y = (t: number) => 8 + ((hi - t) / (hi - lo)) * 32;
  const line = temps.map((t, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(t).toFixed(1)}`).join(" ");
  const last = temps.at(-1)!;
  return (
    <section className="flex flex-col gap-2 rounded-3xl bg-white p-4">
      <span className="flex items-center justify-between">
        <span className="label-caps text-[#0F766E]">Isar</span>
        {!live && <span className="text-[10px] font-semibold text-[#8A5A00]">Demo</span>}
      </span>
      <span className="font-display text-[28px] font-extrabold">{last.toLocaleString("de-DE")} °C</span>
      <svg width="100%" height="48" viewBox="0 0 140 48" role="img" aria-label="Wassertemperatur der letzten 7 Tage">
        <path d={`${line} L${x(temps.length - 1).toFixed(1)} 48 L${x(0).toFixed(1)} 48 Z`} fill="#D7F0EC" />
        <path d={line} fill="none" stroke="#0F766E" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={x(temps.length - 1)} cy={y(last)} r="4" fill="#0F766E" />
      </svg>
      <span className="text-xs text-[#555B66]">Wassertemperatur, 7 Tage</span>
    </section>
  );
}

function Freizeit({ items }: { items: WunderData["freizeit"] }) {
  const max = Math.max(1, ...items.map((f) => f.value));
  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-white p-[18px]">
      <div className="flex items-center justify-between">
        <span className="label-caps text-[#B4235A]">München war unterwegs</span>
        <span className="text-xs text-[#555B66]">letzter Monat</span>
      </div>
      {items.map((f) => (
        <div key={f.name} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-semibold">{f.name}</span>
            <span className="flex items-baseline gap-2">
              <strong className="font-display text-base">{fmt(f.value)}</strong>
              <span className="text-xs font-bold" style={{ color: f.trend >= 0 ? "#18794E" : "#8A5A00" }}>
                {f.trend > 0 ? "+" : ""}{f.trend} %
              </span>
            </span>
          </div>
          <span className="block h-2.5 overflow-hidden rounded-full bg-[#F7E3EB]">
            <span className="block h-full rounded-full bg-[#B4235A]" style={{ width: `${(f.value / max) * 100}%` }} />
          </span>
        </div>
      ))}
      <span className="text-xs text-[#555B66]">Besucher im Vergleich zum Vorjahresmonat</span>
    </section>
  );
}
