DROP TABLE IF EXISTS public.schema_catalog_adoptions;
DROP TABLE IF EXISTS public.schema_catalog_entries;
ALTER TABLE public.extraction_schemas DROP COLUMN IF EXISTS catalog_version;
ALTER TABLE public.extraction_schemas DROP COLUMN IF EXISTS catalog_id;
