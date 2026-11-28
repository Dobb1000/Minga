"use client";

import { useState } from "react";
import { munichPhoto, photoPage, photoUrl } from "@/lib/munich-photos";
import { CATEGORY } from "@/lib/theme";
import type { News } from "@/lib/types";

/**
 * Nachrichtenbild: eigenes Bild der Nachricht, sonst ein passendes München-Foto,
 * und falls das nicht lädt der farbige Platzhalter in der Kategorie-Farbe.
 * className muss die Position mitbringen („absolute inset-0“ oder „relative h-… w-…“).
 */
export function NewsImage({ news, iconSize = 32, className = "" }: { news: News; iconSize?: number; className?: string }) {
  const c = CATEGORY[news.category];
  // 0 = große Version, 1 = kleine Version (manche Originale sind kleiner), 2 = Platzhalter
  const [attempt, setAttempt] = useState(0);
  const big = iconSize >= 64;
  const photo = news.image_url ? null : munichPhoto(news);
  const src = news.image_url
    ? attempt === 0
      ? news.image_url
      : null
    : photo && attempt < 2
      ? photoUrl(photo, big && attempt === 0 ? 960 : 500)
      : null;

  return (
    <span className={`flex items-center justify-center overflow-hidden ${className}`} style={{ background: c.dark, color: c.light }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt=""
          loading={big ? "eager" : "lazy"}
          onError={() => setAttempt((a) => (news.image_url ? 2 : a + 1))}
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <CategoryArt news={news} size={iconSize} />
      )}
    </span>
  );
}

/** Farbige Grafik statt Foto – jede Nachricht bekommt eine eigene Variante */
function CategoryArt({ news, size }: { news: News; size: number }) {
  const c = CATEGORY[news.category];
  let h = 5381;
  for (let i = 0; i < news.id.length; i++) h = (h * 33) ^ news.id.charCodeAt(i);
  h >>>= 0;
  const angle = 110 + (h % 140);
  const x1 = 15 + (h % 50);
  const x2 = 50 + ((h >>> 5) % 45);
  const y2 = 55 + ((h >>> 9) % 40);
  return (
    <span
      className="absolute inset-0 flex items-center justify-center"
      style={{ background: `linear-gradient(${angle}deg, ${c.color} 0%, ${c.dark} 100%)` }}
    >
      <span
        aria-hidden="true"
        className="absolute rounded-full"
        style={{ width: "70%", aspectRatio: "1", left: `${x1 - 35}%`, top: "-25%", background: c.light, opacity: 0.35 }}
      />
      <span
        aria-hidden="true"
        className="absolute rounded-full"
        style={{ width: "45%", aspectRatio: "1", left: `${x2 - 22}%`, top: `${y2 - 22}%`, background: "#FFC81E", opacity: 0.28 }}
      />
      <span className="relative text-white/90">
        <CategoryGlyph category={news.category} size={Math.round(size * 1.1)} />
      </span>
    </span>
  );
}

function CategoryGlyph({ category, size }: { category: News["category"]; size: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (category) {
    case "Wissenschaft": // Kolben
      return (
        <svg {...common}>
          <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" />
          <path d="M7.5 15h9" />
        </svg>
      );
    case "Politik": // Rathaus
      return (
        <svg {...common}>
          <path d="M3 21h18M5 21V10M19 21V10M9 21v-6h6v6M12 3l8 5H4l8-5Z" />
        </svg>
      );
    case "Kultur": // Note
      return (
        <svg {...common}>
          <path d="M9 18V5l11-2v13" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="17.5" cy="16" r="2.5" />
        </svg>
      );
    default: // Sport: Ball
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7l4 3-1.5 4.5h-5L8 10l4-3ZM12 3v4M20.5 9.5 16 10M17.5 19l-3-4.5M6.5 19l3-4.5M3.5 9.5 8 10" />
        </svg>
      );
  }
}

/** Fotografen-Angabe für die München-Fotos (von der Lizenz verlangt) */
export function NewsPhotoCredit({ news }: { news: News }) {
  if (news.image_url) return null;
  const p = munichPhoto(news);
  if (!p) return null;
  return (
    <p className="text-xs text-[#555B66]">
      Symbolfoto:{" "}
      <a href={photoPage(p)} target="_blank" rel="noreferrer" className="underline underline-offset-2">
        {p.author}, {p.license}, Wikimedia Commons
      </a>
    </p>
  );
}
