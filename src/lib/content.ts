import type { EventItem, Story } from "@/lib/data";
import { supabase } from "@/lib/supabase";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/* ---------------- Stories ---------------- */

export type StoryInput = {
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  author: string;
  published_on: string; // YYYY-MM-DD
  image_url: string;
  lede: string;
  body: string[];
  pull_quote: string;
  related_artist: string | null;
  is_published: boolean;
};

export type StoryRow = StoryInput & { id: string; created_at: string };

export function readTime(body: string[]) {
  const words = body.join(" ").split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} min read`;
}

export function toStory(row: StoryRow): Story {
  const [year, month] = row.published_on.split("-");
  return {
    slug: row.slug,
    title: row.title,
    category: row.category,
    excerpt: row.excerpt,
    readTime: readTime(row.body ?? []),
    author: row.author,
    date: `${MONTHS[Number(month) - 1] ?? ""} ${year}`.trim(),
    image: row.image_url,
    lede: row.lede,
    body: row.body ?? [],
    pullQuote: row.pull_quote,
    ...(row.related_artist ? { relatedArtist: row.related_artist } : {}),
  };
}

export async function getPublishedStories(): Promise<Story[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("stories")
    .select("*")
    .eq("is_published", true)
    .order("published_on", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as StoryRow[]).map(toStory);
}

export async function getPublishedStoryBySlug(slug: string): Promise<Story | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("stories")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  if (error) throw error;
  return data ? toStory(data as StoryRow) : null;
}

/** Loader helper: never let a database hiccup take the whole page down. */
export async function safeStories(): Promise<Story[]> {
  try {
    return await getPublishedStories();
  } catch {
    return [];
  }
}

/* ---------------- Events ---------------- */

export type EventInput = {
  slug: string;
  name: string;
  event_date: string; // YYYY-MM-DD
  venue: string;
  city: string;
  lineup: string[];
  category: string;
  image_url: string;
  blurb: string;
  is_published: boolean;
};

export type EventRow = EventInput & { id: string; created_at: string };

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function toEvent(row: EventRow): EventItem {
  const [year, month, day] = row.event_date.split("-");
  const monthLabel = MONTHS[Number(month) - 1] ?? "";
  return {
    slug: row.slug,
    name: row.name,
    date: `${Number(day)} ${monthLabel} ${year}`,
    day: String(Number(day)),
    month: monthLabel,
    venue: row.venue,
    city: row.city,
    lineup: row.lineup ?? [],
    category: row.category,
    image: row.image_url,
    blurb: row.blurb,
    past: row.event_date < todayIso(),
  };
}

export async function getPublishedEvents(): Promise<EventItem[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("is_published", true)
    .order("event_date", { ascending: true });
  if (error) throw error;
  return (data as EventRow[]).map(toEvent);
}

export async function safeEvents(): Promise<EventItem[]> {
  try {
    return await getPublishedEvents();
  } catch {
    return [];
  }
}

/** Static events stay as the base list; database events with the same slug replace them. */
export function mergeBySlug<T extends { slug: string }>(base: T[], extra: T[]): T[] {
  const bySlug = new Map(base.map((item) => [item.slug, item]));
  extra.forEach((item) => bySlug.set(item.slug, item));
  return [...bySlug.values()];
}
