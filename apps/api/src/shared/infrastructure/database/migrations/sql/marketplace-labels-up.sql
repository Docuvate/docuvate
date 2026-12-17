-- One marketplace for schemas and label sets. Labels get a description (their meaning for the
-- classifier) and remember which label set they came from.
-- Idempotent: when migrations are re-applied over an existing schema, the earlier migration may
-- have recreated an empty schema_catalog_entries next to marketplace_entries.
DO $$
BEGIN
  IF to_regclass('public.marketplace_entries') IS NULL THEN
    ALTER TABLE public.schema_catalog_entries RENAME TO marketplace_entries;
    ALTER INDEX IF EXISTS public.schema_catalog_entries_status_idx RENAME TO marketplace_entries_status_idx;
    ALTER INDEX IF EXISTS public.schema_catalog_entries_submitter_idx RENAME TO marketplace_entries_submitter_idx;
  ELSIF to_regclass('public.schema_catalog_entries') IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM public.schema_catalog_entries) THEN
    DROP TABLE public.schema_catalog_entries;
  END IF;
END $$;
ALTER TABLE public.marketplace_entries
  ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'schema' CHECK (kind IN ('schema', 'labels')),
  ADD COLUMN IF NOT EXISTS labels jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.tags
  ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
  ADD COLUMN IF NOT EXISTS catalog_id text,
  ADD COLUMN IF NOT EXISTS catalog_version integer CHECK (catalog_version IS NULL OR catalog_version >= 1);

CREATE TABLE IF NOT EXISTS public.label_catalog_adoptions (
  tag_id uuid PRIMARY KEY REFERENCES public.tags (id) ON DELETE CASCADE,
  catalog_id text NOT NULL,
  tenant_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS label_catalog_adoptions_catalog_idx ON public.label_catalog_adoptions (catalog_id, tenant_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.label_catalog_adoptions TO docuvate_rls_enforcer;
