"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "./supabase/client";
import { assignPhotos } from "./munich-photos";
import type { News } from "./types";

let cache: News[] | null = null;

export function useNews() {
  const [news, setNews] = useState<News[] | null>(cache);
  useEffect(() => {
    getSupabase()
      .from("news")
      .select("*")
      .order("published_at", { ascending: false })
      .limit(40)
      .then(({ data }) => {
        cache = (data as News[]) ?? [];
        assignPhotos(cache);
        setNews(cache);
      });
  }, []);
  return news;
}
