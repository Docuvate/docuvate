DROP TABLE IF EXISTS public.label_catalog_adoptions;
ALTER TABLE public.tags DROP COLUMN IF EXISTS catalog_version, DROP COLUMN IF EXISTS catalog_id, DROP COLUMN IF EXISTS description;
DELETE FROM public.marketplace_entries WHERE kind = 'labels';
ALTER TABLE public.marketplace_entries DROP COLUMN IF EXISTS labels, DROP COLUMN IF EXISTS kind;
ALTER INDEX IF EXISTS public.marketplace_entries_status_idx RENAME TO schema_catalog_entries_status_idx;
ALTER INDEX IF EXISTS public.marketplace_entries_submitter_idx RENAME TO schema_catalog_entries_submitter_idx;
ALTER TABLE public.marketplace_entries RENAME TO schema_catalog_entries;
