-- Published, immutable structured data per document and schema (Docuvate Next P6).
CREATE TABLE IF NOT EXISTS public.document_data_revisions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    tenant_id text NOT NULL,
    document_id uuid NOT NULL,
    schema_id uuid NOT NULL,
    schema_version integer NOT NULL,
    revision integer NOT NULL,
    published_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT document_data_revisions_pkey PRIMARY KEY (id),
    CONSTRAINT document_data_revisions_unique UNIQUE (document_id, schema_id, revision),
    CONSTRAINT document_data_revisions_tenant_id_fkey
        FOREIGN KEY (tenant_id) REFERENCES public."user"(id) ON DELETE CASCADE,
    CONSTRAINT document_data_revisions_document_id_fkey
        FOREIGN KEY (document_id) REFERENCES public.documents(id) ON DELETE CASCADE,
    CONSTRAINT document_data_revisions_schema_id_fkey
        FOREIGN KEY (schema_id) REFERENCES public.extraction_schemas(id) ON DELETE CASCADE,
    CONSTRAINT document_data_revisions_revision_check CHECK (revision >= 1)
);

CREATE INDEX IF NOT EXISTS document_data_revisions_schema_idx
    ON public.document_data_revisions (tenant_id, schema_id, document_id, revision DESC);

CREATE TABLE IF NOT EXISTS public.document_data_revision_values (
    revision_id uuid NOT NULL,
    tenant_id text NOT NULL,
    field_key text NOT NULL,
    value_text text NOT NULL DEFAULT '',
    value_numeric numeric,
    value_date date,
    confidence real,
    confirmed boolean NOT NULL DEFAULT false,
    CONSTRAINT document_data_revision_values_pkey PRIMARY KEY (revision_id, field_key),
    CONSTRAINT document_data_revision_values_revision_id_fkey
        FOREIGN KEY (revision_id) REFERENCES public.document_data_revisions(id) ON DELETE CASCADE,
    CONSTRAINT document_data_revision_values_tenant_id_fkey
        FOREIGN KEY (tenant_id) REFERENCES public."user"(id) ON DELETE CASCADE
);

-- Published revisions never change; only cascades from document/schema/tenant deletion remove them.
CREATE OR REPLACE FUNCTION public.document_data_revisions_immutable() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'published data revisions are immutable';
END $$;

DROP TRIGGER IF EXISTS document_data_revisions_no_update ON public.document_data_revisions;
CREATE TRIGGER document_data_revisions_no_update
    BEFORE UPDATE ON public.document_data_revisions
    FOR EACH ROW EXECUTE FUNCTION public.document_data_revisions_immutable();

DROP TRIGGER IF EXISTS document_data_revision_values_no_update ON public.document_data_revision_values;
CREATE TRIGGER document_data_revision_values_no_update
    BEFORE UPDATE ON public.document_data_revision_values
    FOR EACH ROW EXECUTE FUNCTION public.document_data_revisions_immutable();

ALTER TABLE public.document_data_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_data_revisions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS document_data_revisions_tenant_isolation ON public.document_data_revisions;
CREATE POLICY document_data_revisions_tenant_isolation ON public.document_data_revisions
    USING (tenant_id = current_setting('app.tenant_id', true));
GRANT SELECT, INSERT, DELETE ON public.document_data_revisions TO docuvate_rls_enforcer;

ALTER TABLE public.document_data_revision_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_data_revision_values FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS document_data_revision_values_tenant_isolation ON public.document_data_revision_values;
CREATE POLICY document_data_revision_values_tenant_isolation ON public.document_data_revision_values
    USING (tenant_id = current_setting('app.tenant_id', true));
GRANT SELECT, INSERT, DELETE ON public.document_data_revision_values TO docuvate_rls_enforcer;
