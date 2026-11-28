import { CATEGORY } from "@/lib/theme";
import type { News } from "@/lib/types";
import { IconImage } from "./icons";

/** Nachrichtenbild – oder farbiger Platzhalter in der Kategorie-Farbe (wie im Design) */
export function NewsImage({ news, iconSize = 32, className = "" }: { news: News; iconSize?: number; className?: string }) {
  const c = CATEGORY[news.category];
  return (
    <span
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      style={{ background: c.dark, color: c.light }}
    >
      {news.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={news.image_url} alt="" className="absolute inset-0 size-full object-cover" />
      ) : (
        <IconImage size={iconSize} strokeWidth={1.3} />
      )}
    </span>
  );
}
