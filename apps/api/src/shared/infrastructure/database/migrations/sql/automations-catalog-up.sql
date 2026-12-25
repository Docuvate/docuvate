-- Which marketplace template an automation was copied from, and which version of it.
ALTER TABLE public.automations
  ADD COLUMN IF NOT EXISTS catalog_id text,
  ADD COLUMN IF NOT EXISTS catalog_version integer CHECK (catalog_version IS NULL OR catalog_version >= 1);
