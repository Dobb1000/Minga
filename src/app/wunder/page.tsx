"use client";

import { useDistrict } from "@/components/district-provider";
import { StadtwunderCard } from "@/components/stadtwunder-card";
import { useWunder } from "@/lib/use-wunder";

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
      </div>
    );
  }

  const spielplaetze = districtId ? SPIELPLAETZE_DEMO[districtId] : undefined;

  return (
    <div className="flex flex-col gap-3.5">
      <Title />
      <StadtwunderCard
        babyNames={data.babyNames}
        rad={data.rad}
        isar={data.isar}
        freizeit={data.freizeit}
        playgroundCount={spielplaetze}
      />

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

"use client";

import { useDistrict } from "@/components/district-provider";
import { StadtwunderCard } from "@/components/stadtwunder-card";
import { useWunder } from "@/lib/use-wunder";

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
      </div>
    );
  }

  const spielplaetze = districtId ? SPIELPLAETZE_DEMO[districtId] : undefined;

  return (
    <div className="flex flex-col gap-3.5">
      <Title />
      <StadtwunderCard
        babyNames={data.babyNames}
        rad={data.rad}
        isar={data.isar}
        freizeit={data.freizeit}
        playgroundCount={spielplaetze}
      />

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
