import type { Category } from "./types";

/** Eine Farbe pro Bereich (siehe Design/Designentscheidungen) */
export const AREA = {
  challenge: "#5B3FD1",
  neues: "#18794E",
  wunder: "#1D5FBF",
  moment: "#B4235A",
};

export const CATEGORY: Record<Category, { color: string; tint: string; dark: string; light: string; short: string }> = {
  Wissenschaft: { color: "#1D5FBF", tint: "#E3ECFA", dark: "#17396E", light: "#6F93CF", short: "WI" },
  Politik: { color: "#18794E", tint: "#DFF2E8", dark: "#12513A", light: "#5FA585", short: "RU" },
  Kultur: { color: "#B4235A", tint: "#F7D9E4", dark: "#6E1838", light: "#C9708F", short: "KU" },
  Sport: { color: "#A34D00", tint: "#FBE6D2", dark: "#6B3608", light: "#C98A4E", short: "SP" },
};

export function sourceInitials(source: string) {
  const words = source.split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words.slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}
