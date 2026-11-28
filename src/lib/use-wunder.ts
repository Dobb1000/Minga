"use client";

import { useEffect, useState } from "react";
import type { WunderData } from "./types";

let cache: WunderData | null = null;
let inflight: Promise<WunderData> | null = null;

export function useWunder() {
  const [data, setData] = useState<WunderData | null>(cache);
  useEffect(() => {
    if (cache) return;
    inflight ??= fetch("/api/wunder").then((r) => r.json());
    inflight.then((d) => {
      cache = d;
      setData(d);
    });
  }, []);
  return data;
}
