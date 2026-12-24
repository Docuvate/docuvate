ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS documents_view text
  CONSTRAINT user_preferences_documents_view_check
  CHECK (documents_view IN ('list', 'folders', 'data', 'deadlines'));
