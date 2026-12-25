ALTER TABLE public.automations
  DROP COLUMN IF EXISTS catalog_id,
  DROP COLUMN IF EXISTS catalog_version;
