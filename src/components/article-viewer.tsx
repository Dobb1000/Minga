"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { CATEGORY, sourceInitials } from "@/lib/theme";
import type { News } from "@/lib/types";
import { timeAgo } from "@/lib/utils";
import { markDone } from "./daily-progress";
import { IconChevronLeft, IconChevronRight, IconExternal, IconShare } from "./icons";
import { NewsImage } from "./news-image";

/** Vollbild-Artikel; links/rechts wischen = vorherige/nächste Nachricht */
export function ArticleViewer({
  items,
  index,
  onIndex,
  onClose,
}: {
  items: News[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const startX = useRef<number | null>(null);
  const [w, setW] = useState(390);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const count = items.length;
  const idx = Math.max(0, Math.min(index, count - 1));

  // Tagesfortschritt: Artikel angesehen
  useEffect(() => {
    markDone("news");
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onIndex(Math.min(idx + 1, count - 1));
      if (e.key === "ArrowLeft") onIndex(Math.max(idx - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [idx, count, onIndex, onClose]);

  const go = (i: number) => {
    setDx(0);
    setDragging(false);
    onIndex(Math.max(0, Math.min(i, count - 1)));
  };

  const down = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest("button, a")) return;
    startX.current = e.clientX;
    setDragging(true);
  };
  const move = (e: PointerEvent) => {
    if (startX.current == null) return;
    let d = e.clientX - startX.current;
    if ((idx === 0 && d > 0) || (idx === count - 1 && d < 0)) d /= 3;
    setDx(d);
  };
  const up = () => {
    if (startX.current == null) return;
    startX.current = null;
    if (dx < -60) go(idx + 1);
    else if (dx > 60) go(idx - 1);
    else {
      setDx(0);
      setDragging(false);
    }
  };

  const share = async (n: News) => {
    const data = { title: n.title, text: n.summary, url: n.source_url ?? location.href };
    if (navigator.share) await navigator.share(data).catch(() => {});
    else await navigator.clipboard?.writeText(`${n.title} – ${data.url}`);
  };

  return (
    <div
      ref={ref}
      className="absolute inset-0 z-20 touch-pan-y overflow-hidden bg-white select-none"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerLeave={up}
    >
      <div
        className="flex h-full"
        style={{
          width: w * count,
          transform: `translateX(${-idx * w + dx}px)`,
          transition: dragging ? "none" : "transform 300ms cubic-bezier(0.2, 0.8, 0.2, 1)",
        }}
      >
        {items.map((a) => {
          const c = CATEGORY[a.category];
          return (
            <article key={a.id} className="flex h-full flex-col overflow-y-auto bg-white" style={{ width: w, flex: `0 0 ${w}px` }}>
              <div className="relative h-[360px] shrink-0">
                <NewsImage news={a} iconSize={96} className="absolute inset-0" />
                <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-3 bg-gradient-to-t from-[rgba(10,12,16,0.78)] to-transparent px-[22px] pt-16 pb-11">
                  <span className="rounded-full px-3 py-[5px] text-[13px] font-bold text-white" style={{ background: c.color }}>
                    {a.category}
                  </span>
                  <h1 className="font-display text-[26px] leading-tight font-extrabold text-white">{a.title}</h1>
                </div>
              </div>
              <div className="relative -mt-6 flex flex-col gap-4 rounded-t-3xl bg-white px-[22px] pt-[22px] pb-[110px]">
                <div className="flex items-center gap-3">
                  <div
                    className="flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-extrabold"
                    style={{ background: c.tint, color: c.color }}
                  >
                    {sourceInitials(a.source)}
                  </div>
                  <div className="flex-1">
                    <div className="text-base font-bold">{a.source}</div>
                    <div className="text-[13px] text-[#555B66]">{timeAgo(a.published_at)}</div>
                  </div>
                  {a.source_url && (
                    <a
                      href={a.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-bold text-white"
                      style={{ background: c.color }}
                    >
                      Original <IconExternal />
                    </a>
                  )}
                </div>
                <p className="text-[17px] leading-relaxed font-semibold">{a.summary}</p>
                {a.body && <p className="text-base leading-relaxed text-[#3A3F48]">{a.body}</p>}
              </div>
            </article>
          );
        })}
      </div>

      <div className="absolute inset-x-0 top-0 flex justify-between p-4 pt-[18px]">
        <button
          onClick={onClose}
          aria-label="Zurück zur Liste"
          className="flex size-11 items-center justify-center rounded-full bg-white/90"
        >
          <IconChevronLeft />
        </button>
        <button
          onClick={() => share(items[idx])}
          aria-label="Teilen"
          className="flex size-11 items-center justify-center rounded-full bg-white/90"
        >
          <IconShare />
        </button>
      </div>

      <div className="absolute inset-x-4 bottom-[22px] flex items-center justify-between rounded-full bg-[#15161A] p-1.5 text-white">
        <button
          onClick={() => go(idx - 1)}
          aria-label="Vorherige Nachricht"
          className="flex size-11 items-center justify-center rounded-full"
          style={{ background: idx > 0 ? "#2C2F36" : "transparent" }}
        >
          <IconChevronLeft size={20} />
        </button>
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex gap-1.5">
            {items.map((n, i) => (
              <span
                key={n.id}
                className="block h-1.5 rounded-full transition-all"
                style={{ width: i === idx ? 18 : 6, background: i === idx ? "#FFC81E" : "#5A5F68" }}
              />
            ))}
          </div>
          <span className="text-xs text-[#C9CDD4]">Wischen für die nächste Nachricht</span>
        </div>
        <button
          onClick={() => go(idx + 1)}
          aria-label="Nächste Nachricht"
          className="flex size-11 items-center justify-center rounded-full"
          style={{ background: idx < count - 1 ? "#2C2F36" : "transparent" }}
        >
          <IconChevronRight size={20} strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
}