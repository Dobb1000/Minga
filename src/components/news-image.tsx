"use client";

import { useState } from "react";
import { munichPhoto, photoPage, photoUrl } from "@/lib/munich-photos";
import { CATEGORY } from "@/lib/theme";
import type { News } from "@/lib/types";
import { IconImage } from "./icons";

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
  const src = news.image_url
    ? attempt === 0
      ? news.image_url
      : null
    : attempt < 2
      ? photoUrl(munichPhoto(news), big && attempt === 0 ? 960 : 500)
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
        <IconImage size={iconSize} strokeWidth={1.3} />
      )}
    </span>
  );
}

/** Fotografen-Angabe für die München-Fotos (von der Lizenz verlangt) */
export function NewsPhotoCredit({ news }: { news: News }) {
  if (news.image_url) return null;
  const p = munichPhoto(news);
  return (
    <p className="text-xs text-[#555B66]">
      Symbolfoto:{" "}
      <a href={photoPage(p)} target="_blank" rel="noreferrer" className="underline underline-offset-2">
        {p.author}, {p.license}, Wikimedia Commons
      </a>
    </p>
  );
}
