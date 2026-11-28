export type Category = "Wissenschaft" | "Politik" | "Kultur" | "Sport";

export type News = {
  id: string;
  category: Category;
  title: string;
  summary: string;
  body: string | null;
  source: string;
  source_url: string | null;
  image_url: string | null;
  district_id?: number | null;
  published_at: string;
  /** KI-Prüfung (moderate-news) – öffentlich kommen nur freigegebene News an */
  status?: "pending" | "approved" | "rejected";
  moderation_reason?: string | null;
  positivity?: number | null;
  concerns?: string[];
  checked_by?: "ai" | "filter" | "admin" | "auto" | "error" | null;
  checked_at?: string | null;
};

export type Moment = {
  id: string;
  district_id: number | null;
  text: string;
  author_name: string | null;
  author_avatar: string | null;
  image_path: string | null;
  hearts: number;
  created_at: string;
  day: string;
};

export type EventItem = {
  id: string;
  district_id: number | null;
  title: string;
  description: string | null;
  location: string | null;
  starts_at: string;
  url?: string | null;
  /** 1–10, wie schön/passend laut KI (nur importierte Termine) */
  score?: number | null;
  category?: string | null;
  source?: string;
};

export type WunderData = {
  weather: { temp: number | null; live: boolean };
  sun: { sunrise: string; sunset: string; daylight: string; progress: number; live: boolean };
  rad: {
    stations: Record<string, number[]>;
    days: string[]; // Wochentag-Kürzel
    sunny: boolean[];
    period: string;
    live: boolean;
  };
  babyNames: {
    year: number;
    boys: { name: string; count: number };
    girls: { name: string; count: number };
    live: boolean;
  };
  isar: { temps: number[]; live: boolean };
  freizeit: { name: string; value: number; trend: number }[];
};

export type Profile = {
  id: string;
  name: string;
  district_id: number | null;
  avatar_path: string | null;
  notify_morning: boolean;
  notify_challenge: boolean;
  notify_moments: boolean;
  share_anon: boolean;
  use_location: boolean;
  is_admin?: boolean;
  created_at: string;
};

export type Stats = { moments: number; challenges: number; streak: number; joined: string | null };

/** Öffentlich lesbare Spalten von moments (user_id ist absichtlich nicht dabei) */
export const MOMENT_COLS = "id,district_id,text,author_name,author_avatar,image_path,hearts,created_at,day";
