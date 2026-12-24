ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS setup_seen boolean NOT NULL DEFAULT false;

-- Whoever has documents already is past the first start.
INSERT INTO public.user_preferences (user_id, setup_seen)
SELECT DISTINCT user_id, true FROM public.documents
ON CONFLICT (user_id) DO UPDATE SET setup_seen = true;
