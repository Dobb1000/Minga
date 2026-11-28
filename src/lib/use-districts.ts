"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "./supabase/client";
import type { District } from "./types";

let cache: District[] | null = null;

export function useDistricts() {
  const [districts, setDistricts] = useState<District[]>(cache ?? []);
  useEffect(() => {
    if (cache) return;
    getSupabase()
      .from("districts")
      .select("id, name")
      .order("id")
      .then(({ data }) => {
        cache = (data as District[]) ?? [];
        setDistricts(cache);
      });
  }, []);
  return districts;
}
