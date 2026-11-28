"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ArticleViewer } from "@/components/article-viewer";
import { NewsImage } from "@/components/news-image";
import { CATEGORY } from "@/lib/theme";
import type { News } from "@/lib/types";
import { useNews } from "@/lib/use-news";
import { timeAgo } from "@/lib/utils";

const HERO_N = 4;
const GAP = 12;

export default function NeuesPage() {
  const news = useNews();
  const [article, setArticle] = useState<number | null>(null);

  // /neues?a=2 öffnet direkt einen Artikel (Links von der Startseite)
  useEffect(() => {
    const a = new URLSearchParams(window.location.search).get("a");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (a !== null) setArticle(Number(a));
  }, []);

  const closeArticle = () => {
    setArticle(null);
    window.history.replaceState(null, "", "/neues");
  };

  if (!news) {
    return (
      <div className="flex flex-col gap-3.5">
        <h1 className="font-display px-1 pt-1 text-[28px] font-extrabold">Neues</h1>
        <div className="h-[230px] animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-baseline justify-between px-1 pt-1">
        <h1 className="font-display text-[28px] font-extrabold">Neues</h1>
        <span className="text-[13px] text-[#555B66]">Gute Nachrichten aus München</span>
      </div>

      <HeroCarousel items={news.slice(0, HERO_N)} onOpen={setArticle} />

      <h2 className="font-display mx-1 mt-1.5 text-xl font-semibold text-[#1D5FBF]">Neueste Nachrichten</h2>

      <div className="flex flex-col rounded-[20px] bg-white px-4 py-1">
        {news.map((n, i) => (
          <button
            key={n.id}
            onClick={() => setArticle(i)}
            className={`flex items-center gap-3.5 py-3.5 text-left ${i < news.length - 1 ? "border-b border-[#E7EAEF]" : ""}`}
          >
            <span className="flex flex-1 flex-col gap-1.5">
              <span className="text-base leading-snug font-bold">{n.title}</span>
              <span className="text-[13px] text-[#555B66]">
                {timeAgo(n.published_at)} ·{" "}
                <span className="font-semibold" style={{ color: CATEGORY[n.category].color }}>
                  {n.category}
                </span>
              </span>
            </span>
            <NewsImage news={n} iconSize={28} className="size-[84px] shrink-0 rounded-2xl" />
          </button>
        ))}
      </div>

      {article !== null && news.length > 0 && (
        <ArticleViewer items={news} index={article} onIndex={setArticle} onClose={closeArticle} />
      )}
    </div>
  );
}

/** Mittiges Karussell zum Wischen, Nachbarkarten schauen am Rand raus */
function HeroCarousel({ items, onOpen }: { items: News[]; onOpen: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const startX = useRef<number | null>(null);
  const moved = useRef(false);
  const [w, setW] = useState(390);
  const [idx, setIdx] = useState(0);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = items.length;
  const CW = Math.min(300, w - 90);
  const offset = (w - CW) / 2;
  const go = (i: number) => {
    setIdx(Math.max(0, Math.min(i, n - 1)));
    setDx(0);
    setDragging(false);
  };

  const down = (e: PointerEvent) => {
    startX.current = e.clientX;
    moved.current = false;
    setDragging(true);
  };
  const move = (e: PointerEvent) => {
    if (startX.current == null) return;
    let d = e.clientX - startX.current;
    if (Math.abs(d) > 6) moved.current = true;
    if ((idx === 0 && d > 0) || (idx === n - 1 && d < 0)) d /= 3;
    setDx(d);
  };
  const up = () => {
    if (startX.current == null) return;
    startX.current = null;
    if (dx < -50) go(idx + 1);
    else if (dx > 50) go(idx - 1);
    else {
      setDx(0);
      setDragging(false);
    }
  };

  return (
    <>
      <div
        ref={ref}
        className="-mx-4 touch-pan-y overflow-hidden select-none"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerLeave={up}
      >
        <div
          className="flex"
          style={{
            gap: GAP,
            transform: `translateX(${offset - idx * (CW + GAP) + dx}px)`,
            transition: dragging ? "none" : "transform 320ms cubic-bezier(0.2, 0.8, 0.2, 1)",
          }}
        >
          {items.map((h, i) => (
            <button
              key={h.id}
              onClick={() => {
                if (moved.current) return;
                if (i !== idx) go(i);
                else onOpen(i);
              }}
              className="relative h-[230px] shrink-0 overflow-hidden rounded-3xl text-left transition-[transform,opacity] duration-300"
              style={{ width: CW, transform: `scale(${i === idx ? 1 : 0.9})`, opacity: i === idx ? 1 : 0.7 }}
            >
              <NewsImage news={h} iconSize={64} className="absolute inset-0" />
              <span className="absolute top-3.5 left-3.5 rounded-full bg-[#15161A] px-3 py-[5px] text-xs font-bold text-white">
                {h.category}
              </span>
              <span className="font-display absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgba(10,12,16,0.8)] to-transparent px-4 pt-[50px] pb-4 text-lg leading-snug font-semibold text-white">
                {h.title}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex justify-center gap-1.5">
        {items.map((h, i) => (
          <button
            key={h.id}
            onClick={() => go(i)}
            aria-label={`Meldung ${i + 1}`}
            className="h-2 rounded-full transition-all"
            style={{ width: i === idx ? 22 : 8, background: i === idx ? "#1D5FBF" : "#C9CFD8" }}
          />
        ))}
      </div>
    </>
  );
}
