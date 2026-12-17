-- Schema marketplace: where an adopted schema came from, community submissions with review,
-- and anonymous adoption counts (ids only, no tenant content).
ALTER TABLE public.extraction_schemas ADD COLUMN IF NOT EXISTS catalog_id text;
ALTER TABLE public.extraction_schemas ADD COLUMN IF NOT EXISTS catalog_version integer;

CREATE TABLE IF NOT EXISTS public.schema_catalog_entries (
  id text PRIMARY KEY CHECK (id ~ '^c-[a-z0-9]{8,32}$'),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 500),
  icon text NOT NULL DEFAULT 'file-text',
  category text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  fields jsonb NOT NULL,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  author_name text NOT NULL DEFAULT '' CHECK (char_length(author_name) <= 80),
  license text NOT NULL DEFAULT 'CC-BY-4.0',
  status text NOT NULL CHECK (status IN ('pending', 'published', 'rejected', 'merged')),
  replaces_entry_id text REFERENCES public.schema_catalog_entries(id) ON DELETE SET NULL,
  submitted_by text REFERENCES public."user"(id) ON DELETE SET NULL,
  submitted_tenant text,
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 1000),
  review_note text NOT NULL DEFAULT '' CHECK (char_length(review_note) <= 1000),
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS schema_catalog_entries_status_idx ON public.schema_catalog_entries (status, created_at DESC);
CREATE INDEX IF NOT EXISTS schema_catalog_entries_submitter_idx ON public.schema_catalog_entries (submitted_by);

CREATE TABLE IF NOT EXISTS public.schema_catalog_adoptions (
  schema_id uuid PRIMARY KEY REFERENCES public.extraction_schemas(id) ON DELETE CASCADE,
  catalog_id text NOT NULL,
  tenant_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS schema_catalog_adoptions_catalog_idx ON public.schema_catalog_adoptions (catalog_id, tenant_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.schema_catalog_entries TO docuvate_rls_enforcer;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.schema_catalog_adoptions TO docuvate_rls_enforcer;
