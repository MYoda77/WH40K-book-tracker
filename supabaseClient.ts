import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase environment variables. Please check your .env file."
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database types
export interface Book {
  id: string;
  user_id: string;
  title: string;
  author: string;
  series: string | null;
  series_number: string | null;
  series_id: string | null;
  series_order: number | null;
  category: string | null;
  timeline: string | null;
  characters: string[];
  status: "unread" | "reading" | "completed";
  notes: string | null;
  cover_url: string | null;
  rating: number | null;
  pages_read: number;
  total_pages: number | null;
  date_started: string | null;
  date_completed: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReadingStats {
  user_id: string;
  total_books: number;
  completed_books: number;
  reading_books: number;
  unread_books: number;
  average_rating: number | null;
  total_categories: number;
  total_series: number;
}

export interface Character {
  id: string;
  user_id: string;
  name: string;
  faction: string | null;
  description: string | null;
  first_appearance_book_id: string | null;
  image_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookCharacter {
  book_id: string;
  character_id: string;
  created_at: string;
}

export interface ReadingList {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface ListBook {
  list_id: string;
  book_id: string;
  position: number;
  created_at: string;
}
export interface Quote {
  id: string;
  book_id: string;
  user_id: string;
  text: string;
  page_number: number | null;
  tags: string[] | null;
  created_at: string;
  updated_at: string;
}

export interface Bookmark {
  id: string;
  book_id: string;
  user_id: string;
  page_number: number | null;
  chapter: string | null;
  note: string | null;
  is_current: boolean;
  created_at: string;
  updated_at: string;
}
