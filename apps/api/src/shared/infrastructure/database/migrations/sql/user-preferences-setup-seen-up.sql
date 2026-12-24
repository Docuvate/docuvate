ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS setup_seen boolean NOT NULL DEFAULT false;
