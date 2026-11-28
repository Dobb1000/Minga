export type PostStatus = "pending" | "approved" | "rejected";

export type District = { id: number; name: string };

export type Profile = {
  id: string;
  username: string;
  district_id: number | null;
  points: number;
  streak: number;
  longest_streak: number;
  last_post_date: string | null;
  created_at: string;
};

export type FeedPost = {
  id: string;
  user_id: string;
  username: string;
  district_id: number | null;
  district_name: string | null;
  image_path: string;
  caption: string | null;
  status: PostStatus;
  moderation_reason: string | null;
  positivity: number | null;
  post_date: string;
  created_at: string;
  like_count: number;
  comment_count: number;
  liked_by_me: boolean;
};

export type Comment = {
  id: string;
  post_id: string;
  user_id: string;
  body: string;
  created_at: string;
  profiles: { username: string } | null;
};

export type Fact = { id: string; district_id: number | null; text: string; source: string | null };

export type EventItem = {
  id: string;
  district_id: number | null;
  title: string;
  description: string | null;
  location: string | null;
  starts_at: string;
  url: string | null;
};

export type Reward = {
  id: string;
  title: string;
  partner: string;
  description: string | null;
  cost_points: number;
};
