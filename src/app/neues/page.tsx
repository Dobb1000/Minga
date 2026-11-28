"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { ArticleViewer } from "@/components/article-viewer";
import { useDistrict } from "@/components/district-provider";
import { IconChevronLeft } from "@/components/icons";
import { NewsImage } from "@/components/news-image";
import { DISTRICTS } from "@/lib/districts";
import { CATEGORY, sourceInitials } from "@/lib/theme";
import type { News } from "@/lib/types";
import { useNews } from "@/lib/use-news";
import { timeAgo } from "@/lib/utils";

const HERO_N = 4;
const GAP = 12;
const FILTERS = ["Alle", "Mein Viertel", "Wissenschaft", "Politik", "Kultur", "Sport"] as const;
type Filter = (typeof FILTERS)[number];

/** Nachricht erwähnt das gewählte Viertel */
function inDistrict(n: News, districtId: number | null) {
  const d = DISTRICTS.find((x) => x.id === districtId);
  if (!d) return false;
  if (n.district_id === d.id) return true;
  const text = `${n.title} ${n.summary} ${n.body ?? ""}`.toLowerCase();
  return [d.name, d.short].some((s) => text.includes(s.toLowerCase()));
}

export default function NeuesPage() {
  const news = useNews();
  const { districtId } = useDistrict();
  const [viewer, setViewer] = useState<{ items: News[]; index: number } | null>(null);
  const [discover, setDiscover] = useState(false);

  // /neues?a=2 öffnet direkt einen Artikel (Links von der Startseite)
  useEffect(() => {
    const a = new URLSearchParams(window.location.search).get("a");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (a !== null && news) setViewer({ items: news, index: Number(a) });
  }, [news]);

  const closeArticle = () => {
    setViewer(null);
    window.history.replaceState(null, "", "/neues");
  };
  const open = (items: News[], index: number) => setViewer({ items, index });

  // Oben im Karussell 4 Meldungen (bei wenigen Meldungen 3), unten nur die übrigen – nichts doppelt
  const heroN = news ? (news.length >= HERO_N + 3 ? HERO_N : Math.min(3, news.length)) : 0;
  // „Für dich“: Meldungen aus deinem Viertel zuerst, dann die neuesten
  const forYou = useMemo(() => {
    if (!news) return [];
    return [...news.slice(heroN)].sort((a, b) => Number(inDistrict(b, districtId)) - Number(inDistrict(a, districtId)));
  }, [news, heroN, districtId]);

  if (!news) {
    return (
      <div className="flex flex-col gap-3.5">
        <h1 className="font-display px-1 pt-1 text-[30px] font-extrabold">Neues</h1>
        <div className="h-[214px] animate-pulse rounded-3xl bg-white" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      {discover ? (
        <Discover news={news} districtId={districtId} onBack={() => setDiscover(false)} onOpen={open} />
      ) : (
        <>
          <div className="flex items-center justify-between px-1 pt-1">
            <div>
              <h1 className="font-display text-[30px] leading-tight font-extrabold">Neues</h1>
              <p className="text-sm text-[#555B66]">Gute Nachrichten aus München</p>
            </div>
            <button
              onClick={() => setDiscover(true)}
              aria-label="Nachrichten durchsuchen"
              className="flex size-11 items-center justify-center rounded-full bg-white"
            >
              <IconSearch />
            </button>
          </div>

          <HeroCarousel items={news.slice(0, heroN)} onOpen={(i) => open(news, i)} />

          {forYou.length > 0 && (
            <>
              <div className="-mt-3">
                <SectionHead title="Für dich" onAll={() => setDiscover(true)} />
              </div>
              <div className="-mt-2 flex flex-col gap-3">
                {forYou.map((n, i) => (
                  <NewsRow key={n.id} n={n} mine={inDistrict(n, districtId)} onOpen={() => open(forYou, i)} />
                ))}
              </div>
            </>
          )}
        </>
      )}

      {viewer && viewer.items.length > 0 && (
        <ArticleViewer
          items={viewer.items}
          index={viewer.index}
          onIndex={(index) => setViewer({ ...viewer, index })}
          onClose={closeArticle}
        />
      )}
    </div>
  );
}

function SectionHead({ title, onAll }: { title: string; onAll: () => void }) {
  return (
    <div className="flex items-center justify-between px-1">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      <button onClick={onAll} className="min-h-11 text-sm font-semibold text-[#1D5FBF]">
        Alle
      </button>
    </div>
  );
}

function IconSearch({ size = 20 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

/** Eine Nachricht in der Liste: Bild links, Text rechts – ohne extra Kasten */
function NewsRow({ n, mine, onOpen }: { n: News; mine: boolean; onOpen: () => void }) {
  const c = CATEGORY[n.category];
  return (
    <button onClick={onOpen} className="flex items-center gap-3.5 rounded-2xl text-left">
      <NewsImage news={n} iconSize={28} className="relative h-[84px] w-[104px] shrink-0 rounded-2xl" />
      <span className="flex min-w-0 flex-col gap-1">
        <span className="text-xs font-bold" style={{ color: c.color }}>
          {n.category}
          {mine && " · Dein Viertel"}
        </span>
        <span className="text-base leading-snug font-semibold">{n.title}</span>
        <span className="flex items-center gap-1.5 text-[13px] text-[#555B66]">
          <span
            className="flex size-5 shrink-0 items-center justify-center rounded-full text-[8px] font-extrabold"
            style={{ background: c.tint, color: c.dark }}
          >
            {sourceInitials(n.source)}
          </span>
          <span className="truncate">{n.source}</span>
          <span aria-hidden="true">•</span>
          <span className="shrink-0">{timeAgo(n.published_at)}</span>
        </span>
      </span>
    </button>
  );
}

/** Alle Nachrichten mit Suche und Filtern */
function Discover({
  news,
  districtId,
  onBack,
  onOpen,
}: {
  news: News[];
  districtId: number | null;
  onBack: () => void;
  onOpen: (items: News[], index: number) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("Alle");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return news.filter((n) => {
      if (filter === "Mein Viertel" && !inDistrict(n, districtId)) return false;
      if (filter !== "Alle" && filter !== "Mein Viertel" && n.category !== filter) return false;
      return !q || `${n.title} ${n.summary} ${n.source}`.toLowerCase().includes(q);
    });
  }, [news, query, filter, districtId]);

  return (
    <>
      <button onClick={onBack} aria-label="Zurück zu Neues" className="flex size-11 items-center justify-center rounded-full bg-white">
        <IconChevronLeft size={20} />
      </button>
      <div className="px-1">
        <h1 className="font-display text-[32px] leading-tight font-extrabold">Entdecken</h1>
        <p className="text-sm text-[#555B66]">Alle guten Nachrichten aus München</p>
      </div>

      <label className="flex min-h-[50px] items-center gap-2.5 rounded-2xl border border-[#E1E5EB] bg-white px-4 text-[#555B66]">
        <IconSearch size={18} />
        <span className="sr-only">Nachrichten durchsuchen</span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Suche nach Thema oder Ort"
          className="min-w-0 flex-1 bg-transparent text-[15px] text-[#15161A] outline-none placeholder:text-[#6B717C]"
        />
      </label>

      <div role="group" aria-label="Kategorie" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-semibold ${
              filter === f ? "border-[#15161A] bg-[#15161A] text-white" : "border-[#D5DAE1] bg-white"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        {results.map((n, i) => (
          <NewsRow key={n.id} n={n} mine={inDistrict(n, districtId)} onOpen={() => onOpen(results, i)} />
        ))}
        {results.length === 0 && (
          <p className="px-1 py-2 text-[15px] text-[#555B66]">Hier gibt es gerade nichts Neues. Schau morgen wieder vorbei.</p>
        )}
      </div>
    </>
  );
}

/**
 * Karussell wie im Vorbild: die aktuelle Karte groß in der Mitte,
 * links und rechts schauen die Nachbarn kleiner heraus. Läuft endlos im Kreis.
 */
function HeroCarousel({ items, onOpen }: { items: News[]; onOpen: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const startX = useRef<number | null>(null);
  const moved = useRef(false);
  const n = items.length;
  const loop = n > 2;
  // Drei Kopien hintereinander; wir starten in der mittleren, damit links und rechts immer Nachbarn sind
  const slides = loop ? [...items, ...items, ...items] : items;
  const [w, setW] = useState(390);
  const [pos, setPos] = useState(loop ? n : 0);
  const [dx, setDx] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const current = ((pos % n) + n) % n;
  // Breite Karten: an den Rändern schauen die Nachbarn nur noch ein kleines Stück heraus
  const CW = w - 52;
  const offset = (w - CW) / 2;

  const go = (p: number) => {
    setAnimate(true);
    setPos(loop ? p : Math.max(0, Math.min(p, n - 1)));
    setDx(0);
    setDragging(false);
  };
  // Nach der Animation unbemerkt in die mittlere Kopie zurückspringen
  const settle = () => {
    if (!loop || (pos >= n && pos < 2 * n)) return;
    setAnimate(false);
    setPos(current + n);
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
    if (!loop && ((pos === 0 && d > 0) || (pos === n - 1 && d < 0))) d /= 3;
    setDx(d);
  };
  const up = () => {
    if (startX.current == null) return;
    startX.current = null;
    if (dx < -50) go(pos + 1);
    else if (dx > 50) go(pos - 1);
    else {
      setDx(0);
      setDragging(false);
    }
  };

  return (
    <div className="-mt-1.5 flex flex-col gap-3">
      <div
        ref={ref}
        className="-mx-4 -my-2 touch-pan-y overflow-hidden py-4 select-none"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerLeave={up}
      >
        <div
          className="flex items-center"
          onTransitionEnd={(e) => e.target === e.currentTarget && settle()}
          style={{
            gap: GAP,
            transform: `translateX(${offset - pos * (CW + GAP) + dx}px)`,
            transition: dragging || !animate ? "none" : "transform 320ms cubic-bezier(0.2, 0.8, 0.2, 1)",
          }}
        >
          {slides.map((h, i) => {
            const c = CATEGORY[h.category];
            const active = i === pos;
            return (
              <button
                key={`${h.id}-${i}`}
                tabIndex={active ? 0 : -1}
                aria-hidden={!active}
                onClick={() => {
                  if (moved.current) return;
                  if (!active) go(i);
                  else onOpen(i % n);
                }}
                className="relative h-[220px] shrink-0 overflow-hidden rounded-3xl text-left shadow-[0_6px_16px_rgba(21,22,26,0.14)]"
                style={{
                  width: CW,
                  transform: `scale(${active ? 1 : 0.9})`,
                  // Nachbarn schrumpfen zur Mitte hin, damit ihr Rand sichtbar bleibt
                  transformOrigin: i < pos ? "right center" : i > pos ? "left center" : "center",
                  transition: animate ? "transform 300ms ease" : "none",
                }}
              >
                <NewsImage news={h} iconSize={64} className="absolute inset-0" />
                <span
                  className="absolute top-3.5 left-3.5 rounded-full px-[11px] py-[5px] text-xs font-bold text-white"
                  style={{ background: c.color }}
                >
                  {h.category}
                </span>
                <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1.5 bg-gradient-to-t from-[rgba(10,12,16,0.85)] to-transparent px-4 pt-14 pb-4">
                  <span className="flex items-center gap-[7px] text-xs text-[#E8EAEE]">
                    <span
                      className="flex size-[22px] items-center justify-center rounded-full text-[9px] font-extrabold"
                      style={{ background: c.tint, color: c.dark }}
                    >
                      {sourceInitials(h.source)}
                    </span>
                    <span className="font-semibold text-white">{h.source}</span> · {timeAgo(h.published_at)}
                  </span>
                  <span className="font-display line-clamp-3 text-xl leading-tight font-bold text-white">{h.title}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex justify-center gap-1.5">
        {items.map((h, i) => (
          <button
            key={h.id}
            onClick={() => go((loop ? n : 0) + i)}
            aria-label={`Meldung ${i + 1}`}
            className="h-2 rounded-full transition-all"
            style={{ width: i === current ? 22 : 8, background: i === current ? "#1D5FBF" : "#C9CFD8" }}
          />
        ))}
      </div>
    </div>
  );
}
