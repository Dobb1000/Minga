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
  published_at: string;
};

export type Moment = {
  id: string;
  district_id: number | null;
  text: string;
  author_name: string | null;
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
  isar: { temps: number[]; live: boolean };
  freizeit: { name: string; value: number; trend: number }[];
};
