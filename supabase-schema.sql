-- Warhammer 40K Book Tracker - Supabase Schema
-- Run this in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================
-- Core: books
-- ==============================================
CREATE TABLE IF NOT EXISTS public.books (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  series TEXT,
  series_number TEXT,
  category TEXT,
  timeline TEXT,
  characters TEXT[],
  status TEXT CHECK (status IN ('unread', 'reading', 'completed')) DEFAULT 'unread',
  notes TEXT,
  cover_url TEXT,
  rating INTEGER CHECK (rating >= 0 AND rating <= 5),
  pages_read INTEGER DEFAULT 0,
  total_pages INTEGER,
  date_started TIMESTAMP,
  date_completed TIMESTAMP,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS books_user_id_idx ON public.books(user_id);
CREATE INDEX IF NOT EXISTS books_status_idx ON public.books(status);
CREATE INDEX IF NOT EXISTS books_category_idx ON public.books(category);

ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own books" ON public.books;
DROP POLICY IF EXISTS "Users can insert their own books" ON public.books;
DROP POLICY IF EXISTS "Users can update their own books" ON public.books;
DROP POLICY IF EXISTS "Users can delete their own books" ON public.books;

CREATE POLICY "Users can view their own books"
  ON public.books FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can insert their own books"
  ON public.books FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update their own books"
  ON public.books FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can delete their own books"
  ON public.books FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- updated_at trigger helper
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recreate trigger for books.updated_at
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE t.tgname = 'update_books_updated_at'
      AND c.relname = 'books'
      AND n.nspname = 'public'
      AND NOT t.tgisinternal
  ) THEN
    EXECUTE 'DROP TRIGGER update_books_updated_at ON public.books;';
  END IF;
END$$;

CREATE TRIGGER update_books_updated_at
BEFORE UPDATE ON public.books
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==============================================
-- reading_goals
-- ==============================================
CREATE TABLE IF NOT EXISTS public.reading_goals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  year INTEGER NOT NULL,
  target_books INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, year)
);

CREATE INDEX IF NOT EXISTS reading_goals_user_id_idx ON public.reading_goals(user_id);
CREATE INDEX IF NOT EXISTS reading_goals_year_idx ON public.reading_goals(year);

ALTER TABLE public.reading_goals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own reading goals" ON public.reading_goals;
DROP POLICY IF EXISTS "Users can insert their own reading goals" ON public.reading_goals;
DROP POLICY IF EXISTS "Users can update their own reading goals" ON public.reading_goals;
DROP POLICY IF EXISTS "Users can delete their own reading goals" ON public.reading_goals;

CREATE POLICY "Users can view their own reading goals"
  ON public.reading_goals FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can insert their own reading goals"
  ON public.reading_goals FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update their own reading goals"
  ON public.reading_goals FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can delete their own reading goals"
  ON public.reading_goals FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- updated_at trigger for reading_goals
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE t.tgname = 'update_reading_goals_updated_at'
      AND c.relname = 'reading_goals'
      AND n.nspname = 'public'
      AND NOT t.tgisinternal
  ) THEN
    EXECUTE 'DROP TRIGGER update_reading_goals_updated_at ON public.reading_goals;';
  END IF;
END$$;

CREATE TRIGGER update_reading_goals_updated_at
BEFORE UPDATE ON public.reading_goals
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==============================================
-- characters
-- ==============================================
CREATE TABLE IF NOT EXISTS public.characters (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  faction TEXT,
  description TEXT,
  first_appearance_book_id UUID REFERENCES public.books(id) ON DELETE SET NULL,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS characters_user_id_idx ON public.characters(user_id);
CREATE INDEX IF NOT EXISTS characters_faction_idx ON public.characters(faction);
CREATE INDEX IF NOT EXISTS characters_name_idx ON public.characters(name);

ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own characters" ON public.characters;
DROP POLICY IF EXISTS "Users can insert their own characters" ON public.characters;
DROP POLICY IF EXISTS "Users can update their own characters" ON public.characters;
DROP POLICY IF EXISTS "Users can delete their own characters" ON public.characters;

CREATE POLICY "Users can view their own characters"
  ON public.characters FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can insert their own characters"
  ON public.characters FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update their own characters"
  ON public.characters FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can delete their own characters"
  ON public.characters FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- updated_at trigger for characters
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE t.tgname = 'update_characters_updated_at'
      AND c.relname = 'characters'
      AND n.nspname = 'public'
      AND NOT t.tgisinternal
  ) THEN
    EXECUTE 'DROP TRIGGER update_characters_updated_at ON public.characters;';
  END IF;
END$$;

CREATE TRIGGER update_characters_updated_at
BEFORE UPDATE ON public.characters
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==============================================
-- book_characters (junction)
-- ==============================================
CREATE TABLE IF NOT EXISTS public.book_characters (
  book_id UUID REFERENCES public.books(id) ON DELETE CASCADE NOT NULL,
  character_id UUID REFERENCES public.characters(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (book_id, character_id)
);

CREATE INDEX IF NOT EXISTS book_characters_book_id_idx ON public.book_characters(book_id);
CREATE INDEX IF NOT EXISTS book_characters_character_id_idx ON public.book_characters(character_id);

ALTER TABLE public.book_characters ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view book_characters for their books" ON public.book_characters;
DROP POLICY IF EXISTS "Users can insert book_characters for their books" ON public.book_characters;
DROP POLICY IF EXISTS "Users can delete book_characters for their books" ON public.book_characters;

CREATE POLICY "Users can view book_characters for their books"
  ON public.book_characters FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.books
      WHERE public.books.id = public.book_characters.book_id
        AND public.books.user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "Users can insert book_characters for their books"
  ON public.book_characters FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.books
      WHERE public.books.id = public.book_characters.book_id
        AND public.books.user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "Users can delete book_characters for their books"
  ON public.book_characters FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.books
      WHERE public.books.id = public.book_characters.book_id
        AND public.books.user_id = (SELECT auth.uid())
    )
  );

-- ==============================================
-- reading_stats view
-- ==============================================
CREATE OR REPLACE VIEW public.reading_stats AS
SELECT
  user_id,
  COUNT(*) AS total_books,
  COUNT(*) FILTER (WHERE status = 'completed') AS completed_books,
  COUNT(*) FILTER (WHERE status = 'reading') AS reading_books,
  COUNT(*) FILTER (WHERE status = 'unread') AS unread_books,
  AVG(rating) FILTER (WHERE rating IS NOT NULL) AS average_rating,
  COUNT(DISTINCT category) AS total_categories,
  COUNT(DISTINCT series) FILTER (WHERE series IS NOT NULL) AS total_series
FROM public.books
GROUP BY user_id;

GRANT SELECT ON public.reading_stats TO authenticated;

-- ==============================================
-- reading_lists and list_books
-- ==============================================
CREATE TABLE IF NOT EXISTS public.reading_lists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  is_public BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS reading_lists_user_id_idx ON public.reading_lists(user_id);
CREATE INDEX IF NOT EXISTS reading_lists_is_public_idx ON public.reading_lists(is_public);

ALTER TABLE public.reading_lists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own reading lists" ON public.reading_lists;
DROP POLICY IF EXISTS "Users can insert their own reading lists" ON public.reading_lists;
DROP POLICY IF EXISTS "Users can update their own reading lists" ON public.reading_lists;
DROP POLICY IF EXISTS "Users can delete their own reading lists" ON public.reading_lists;

CREATE POLICY "Users can view their own reading lists"
  ON public.reading_lists FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id OR is_public = TRUE);

CREATE POLICY "Users can insert their own reading lists"
  ON public.reading_lists FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update their own reading lists"
  ON public.reading_lists FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can delete their own reading lists"
  ON public.reading_lists FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- updated_at trigger for reading_lists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_trigger t
    JOIN pg_class c ON c.oid = t.tgrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE t.tgname = 'update_reading_lists_updated_at'
      AND c.relname = 'reading_lists'
      AND n.nspname = 'public'
      AND NOT t.tgisinternal
  ) THEN
    EXECUTE 'DROP TRIGGER update_reading_lists_updated_at ON public.reading_lists;';
  END IF;
END$$;

CREATE TRIGGER update_reading_lists_updated_at
BEFORE UPDATE ON public.reading_lists
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- list_books
CREATE TABLE IF NOT EXISTS public.list_books (
  list_id UUID REFERENCES public.reading_lists(id) ON DELETE CASCADE NOT NULL,
  book_id UUID REFERENCES public.books(id) ON DELETE CASCADE NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (list_id, book_id)
);

CREATE INDEX IF NOT EXISTS list_books_list_id_idx ON public.list_books(list_id);
CREATE INDEX IF NOT EXISTS list_books_book_id_idx ON public.list_books(book_id);
CREATE INDEX IF NOT EXISTS list_books_position_idx ON public.list_books(list_id, position);

ALTER TABLE public.list_books ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view list_books for their lists or public lists" ON public.list_books;
DROP POLICY IF EXISTS "Users can insert list_books for their lists" ON public.list_books;
DROP POLICY IF EXISTS "Users can update list_books for their lists" ON public.list_books;
DROP POLICY IF EXISTS "Users can delete list_books for their lists" ON public.list_books;

CREATE POLICY "Users can view list_books for their lists or public lists"
  ON public.list_books FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.reading_lists
      WHERE public.reading_lists.id = public.list_books.list_id
        AND (public.reading_lists.user_id = (SELECT auth.uid()) OR public.reading_lists.is_public = TRUE)
    )
  );

CREATE POLICY "Users can insert list_books for their lists"
  ON public.list_books FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.reading_lists
      WHERE public.reading_lists.id = public.list_books.list_id
        AND public.reading_lists.user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "Users can update list_books for their lists"
  ON public.list_books FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.reading_lists
      WHERE public.reading_lists.id = public.list_books.list_id
        AND public.reading_lists.user_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "Users can delete list_books for their lists"
  ON public.list_books FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.reading_lists
      WHERE public.reading_lists.id = public.list_books.list_id
        AND public.reading_lists.user_id = (SELECT auth.uid())
    )
  );

-- ==============================================
-- Feature #18: Book Quotes Collection
-- ==============================================
CREATE TABLE IF NOT EXISTS public.quotes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  page_number INTEGER,
  tags TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quotes_book_id ON public.quotes(book_id);
CREATE INDEX IF NOT EXISTS idx_quotes_user_id ON public.quotes(user_id);

ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own quotes" ON public.quotes;
DROP POLICY IF EXISTS "Users can insert their own quotes" ON public.quotes;
DROP POLICY IF EXISTS "Users can update their own quotes" ON public.quotes;
DROP POLICY IF EXISTS "Users can delete their own quotes" ON public.quotes;

CREATE POLICY "Users can view their own quotes"
  ON public.quotes FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can insert their own quotes"
  ON public.quotes FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update their own quotes"
  ON public.quotes FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can delete their own quotes"
  ON public.quotes FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- updated_at trigger for quotes
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'update_quotes_updated_at'
      AND tgrelid = 'public.quotes'::regclass
  ) THEN
    DROP TRIGGER update_quotes_updated_at ON public.quotes;
  END IF;
END$$;

CREATE TRIGGER update_quotes_updated_at
BEFORE UPDATE ON public.quotes
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- ==============================================
-- Feature #20: Bookmarks & Notes
-- ==============================================
CREATE TABLE IF NOT EXISTS public.bookmarks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  book_id UUID NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  page_number INTEGER,
  chapter TEXT,
  note TEXT,
  is_current BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_book_id ON public.bookmarks(book_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_user_id ON public.bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_current ON public.bookmarks(is_current);

ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own bookmarks" ON public.bookmarks;
DROP POLICY IF EXISTS "Users can insert their own bookmarks" ON public.bookmarks;
DROP POLICY IF EXISTS "Users can update their own bookmarks" ON public.bookmarks;
DROP POLICY IF EXISTS "Users can delete their own bookmarks" ON public.bookmarks;

CREATE POLICY "Users can view their own bookmarks"
  ON public.bookmarks FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can insert their own bookmarks"
  ON public.bookmarks FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update their own bookmarks"
  ON public.bookmarks FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can delete their own bookmarks"
  ON public.bookmarks FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- updated_at trigger for bookmarks
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'update_bookmarks_updated_at'
      AND tgrelid = 'public.bookmarks'::regclass
  ) THEN
    DROP TRIGGER update_bookmarks_updated_at ON public.bookmarks;
  END IF;
END$$;

CREATE TRIGGER update_bookmarks_updated_at
BEFORE UPDATE ON public.bookmarks
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- ==============================================
-- Feature #25: Book Series Management
-- ==============================================
CREATE TABLE IF NOT EXISTS public.book_series (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  total_books INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS book_series_user_id_idx ON public.book_series(user_id);

ALTER TABLE public.book_series ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own series" ON public.book_series;
DROP POLICY IF EXISTS "Users can insert their own series" ON public.book_series;
DROP POLICY IF EXISTS "Users can update their own series" ON public.book_series;
DROP POLICY IF EXISTS "Users can delete their own series" ON public.book_series;

CREATE POLICY "Users can view their own series"
  ON public.book_series FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can insert their own series"
  ON public.book_series FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update their own series"
  ON public.book_series FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can delete their own series"
  ON public.book_series FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

ALTER TABLE public.books ADD COLUMN IF NOT EXISTS series_id UUID REFERENCES public.book_series(id) ON DELETE SET NULL;
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS series_order INTEGER;

CREATE INDEX IF NOT EXISTS books_series_id_idx ON public.books(series_id);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'update_book_series_updated_at'
      AND tgrelid = 'public.book_series'::regclass
  ) THEN
    DROP TRIGGER update_book_series_updated_at ON public.book_series;
  END IF;
END$$;

CREATE TRIGGER update_book_series_updated_at
BEFORE UPDATE ON public.book_series
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- ==============================================
-- Feature #30: Gamification System
-- ==============================================
CREATE TABLE IF NOT EXISTS public.user_gamification (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  xp INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  streak_days INTEGER DEFAULT 0,
  last_activity_date DATE,
  total_books_completed INTEGER DEFAULT 0,
  total_pages_read INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.user_gamification ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own gamification" ON public.user_gamification;
DROP POLICY IF EXISTS "Users can insert their own gamification" ON public.user_gamification;
DROP POLICY IF EXISTS "Users can update their own gamification" ON public.user_gamification;

CREATE POLICY "Users can view their own gamification"
  ON public.user_gamification FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can insert their own gamification"
  ON public.user_gamification FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can update their own gamification"
  ON public.user_gamification FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE TABLE IF NOT EXISTS public.achievements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  requirement_type TEXT NOT NULL,
  requirement_value INTEGER NOT NULL,
  xp_reward INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Seed achievements (idempotent via ON CONFLICT)
INSERT INTO public.achievements (name, description, icon, requirement_type, requirement_value, xp_reward) VALUES
  ('First Steps', 'Complete your first book', '??', 'books_completed', 1, 100),
  ('Bookworm', 'Complete 10 books', '??', 'books_completed', 10, 500),
  ('Scholar', 'Complete 25 books', '??', 'books_completed', 25, 1000),
  ('Lore Master', 'Complete 50 books', '??', 'books_completed', 50, 2500),
  ('Emperor''s Champion', 'Complete 100 books', '??', 'books_completed', 100, 5000),
  ('Speed Reader', 'Read 1000 pages', '?', 'pages_read', 1000, 300),
  ('Marathon Reader', 'Read 5000 pages', '??', 'pages_read', 5000, 1500),
  ('Dedicated', 'Maintain a 7-day streak', '??', 'streak', 7, 500),
  ('Unstoppable', 'Maintain a 30-day streak', '??', 'streak', 30, 2000),
  ('Perfect Score', 'Rate 10 books with 5 stars', '?', 'rating', 10, 750)
ON CONFLICT (name) DO NOTHING;

ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view achievements" ON public.achievements;

CREATE POLICY "Anyone can view achievements"
  ON public.achievements FOR SELECT TO authenticated
  USING (true);

CREATE TABLE IF NOT EXISTS public.user_achievements (
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id UUID REFERENCES public.achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (user_id, achievement_id)
);

CREATE INDEX IF NOT EXISTS user_achievements_user_id_idx ON public.user_achievements(user_id);

ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own achievements" ON public.user_achievements;
DROP POLICY IF EXISTS "Users can insert their own achievements" ON public.user_achievements;

CREATE POLICY "Users can view their own achievements"
  ON public.user_achievements FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY "Users can insert their own achievements"
  ON public.user_achievements FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- updated_at trigger for user_gamification
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'update_user_gamification_updated_at'
      AND tgrelid = 'public.user_gamification'::regclass
  ) THEN
    DROP TRIGGER update_user_gamification_updated_at ON public.user_gamification;
  END IF;
END$$;

CREATE TRIGGER update_user_gamification_updated_at
BEFORE UPDATE ON public.user_gamification
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();