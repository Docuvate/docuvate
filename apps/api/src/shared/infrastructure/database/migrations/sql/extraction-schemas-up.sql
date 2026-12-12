CREATE TABLE IF NOT EXISTS public.extraction_schemas (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    tenant_id text NOT NULL,
    name text NOT NULL,
    description text NOT NULL DEFAULT '',
    icon text NOT NULL DEFAULT 'file-text',
    draft jsonb NOT NULL DEFAULT '{"fields":[],"labelIds":[]}'::jsonb,
    active_version integer,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT extraction_schemas_pkey PRIMARY KEY (id),
    CONSTRAINT extraction_schemas_tenant_id_fkey
        FOREIGN KEY (tenant_id) REFERENCES public."user"(id) ON DELETE CASCADE,
    CONSTRAINT extraction_schemas_name_check CHECK (char_length(btrim(name)) BETWEEN 1 AND 80)
);

CREATE UNIQUE INDEX IF NOT EXISTS extraction_schemas_tenant_name_idx
    ON public.extraction_schemas (tenant_id, lower(btrim(name)));

CREATE TABLE IF NOT EXISTS public.extraction_schema_versions (
    schema_id uuid NOT NULL,
    tenant_id text NOT NULL,
    version integer NOT NULL,
    note text NOT NULL DEFAULT '',
    definition jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT extraction_schema_versions_pkey PRIMARY KEY (schema_id, version),
    CONSTRAINT extraction_schema_versions_schema_id_fkey
        FOREIGN KEY (schema_id) REFERENCES public.extraction_schemas(id) ON DELETE CASCADE,
    CONSTRAINT extraction_schema_versions_tenant_id_fkey
        FOREIGN KEY (tenant_id) REFERENCES public."user"(id) ON DELETE CASCADE,
    CONSTRAINT extraction_schema_versions_version_check CHECK (version >= 1)
);

CREATE INDEX IF NOT EXISTS extraction_schema_versions_tenant_idx
    ON public.extraction_schema_versions (tenant_id);

ALTER TABLE public.extraction_schemas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extraction_schemas FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS extraction_schemas_tenant_isolation ON public.extraction_schemas;
CREATE POLICY extraction_schemas_tenant_isolation ON public.extraction_schemas
    USING (tenant_id = current_setting('app.tenant_id', true));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.extraction_schemas TO docuvate_rls_enforcer;

ALTER TABLE public.extraction_schema_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extraction_schema_versions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS extraction_schema_versions_tenant_isolation ON public.extraction_schema_versions;
CREATE POLICY extraction_schema_versions_tenant_isolation ON public.extraction_schema_versions
    USING (tenant_id = current_setting('app.tenant_id', true));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.extraction_schema_versions TO docuvate_rls_enforcer;
