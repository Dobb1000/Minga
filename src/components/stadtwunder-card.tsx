"use client";

import { useEffect, useMemo, useState } from "react";
import { markDone } from "@/components/daily-progress";
import { useDistrict } from "@/components/district-provider";
import { IconExternal } from "@/components/icons";
import { districtShort } from "@/lib/districts";
import { KIND_LABEL, stadtwunderForDay, type StadtwunderKind } from "@/lib/stadtwunder";
import { todayMunich } from "@/lib/utils";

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

export function StadtwunderCard() {
  const { districtId } = useDistrict();
  const [offset, setOffset] = useState(0);
  const list = useMemo(() => stadtwunderForDay(todayMunich(), districtId), [districtId]);

  // Tagesfortschritt: Stadtwunder des Tages entdeckt
  useEffect(() => markDone("fact"), []);

  if (!list.length) return null;
  const sw = list[offset % list.length];
  const chip = sw.kind === "viertel" ? `Aus ${districtShort(districtId)}` : KIND_LABEL[sw.kind];

  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-white p-[18px]" aria-labelledby="stadtwunder-titel">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-xl bg-[#E3ECFA] text-[#1D5FBF]">
            <KindIcon kind={sw.kind} />
          </span>
          <span className="label-caps text-[#1D5FBF]">Stadtwunder des Tages</span>
        </div>
        <span className="shrink-0 rounded-full bg-[#E3ECFA] px-2.5 py-1 text-xs font-semibold text-[#17396E]">
          {chip}
        </span>
      </div>

      <div aria-live="polite" className="flex flex-col gap-1.5">
        <h2 id="stadtwunder-titel" className="font-display text-[22px] leading-tight font-extrabold">
          {sw.title}
        </h2>
        <p className="text-[15px] leading-relaxed">{sw.text}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <a
          href={sw.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 items-center gap-1.5 text-[13px] font-semibold text-[#1D5FBF] underline-offset-2 hover:underline"
        >
          Quelle: {sw.source}
          <IconExternal />
        </a>
        {list.length > 1 && (
          <button
            type="button"
            onClick={() => setOffset((o) => o + 1)}
            className="min-h-11 rounded-full bg-[#FFC81E] px-4 text-sm font-bold text-[#15161A]"
          >
            Noch ein Stadtwunder
          </button>
        )}
      </div>
    </section>
  );
}
