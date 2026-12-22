-- ML pipeline profiles (ADR 025). Revisions are immutable; revision 0 is the built-in Legacy
-- preset and has no rows. The state row is installation-wide.
CREATE TABLE IF NOT EXISTS public.ml_pipeline_profiles (
    revision integer GENERATED ALWAYS AS IDENTITY,
    preset text NOT NULL,
    note text NOT NULL DEFAULT '',
    created_by text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ml_pipeline_profiles_pkey PRIMARY KEY (revision),
    CONSTRAINT ml_pipeline_profiles_preset_check CHECK (preset IN ('legacy', 'prism'))
);

CREATE TABLE IF NOT EXISTS public.ml_pipeline_bindings (
    revision integer NOT NULL,
    slot_id text NOT NULL,
    implementation_id text NOT NULL,
    artifact_id text,
    artifact_digest text,
    encoder_space_id text,
    is_override boolean NOT NULL DEFAULT false,
    CONSTRAINT ml_pipeline_bindings_pkey PRIMARY KEY (revision, slot_id),
    CONSTRAINT ml_pipeline_bindings_revision_fkey FOREIGN KEY (revision)
        REFERENCES public.ml_pipeline_profiles(revision) ON DELETE CASCADE
);

CREATE OR REPLACE FUNCTION public.ml_pipeline_profile_immutable() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'ML pipeline profile revisions are immutable';
END $$;

DROP TRIGGER IF EXISTS ml_pipeline_profiles_immutable ON public.ml_pipeline_profiles;
CREATE TRIGGER ml_pipeline_profiles_immutable BEFORE UPDATE ON public.ml_pipeline_profiles
    FOR EACH ROW EXECUTE FUNCTION public.ml_pipeline_profile_immutable();
DROP TRIGGER IF EXISTS ml_pipeline_bindings_immutable ON public.ml_pipeline_bindings;
CREATE TRIGGER ml_pipeline_bindings_immutable BEFORE UPDATE ON public.ml_pipeline_bindings
    FOR EACH ROW EXECUTE FUNCTION public.ml_pipeline_profile_immutable();

CREATE TABLE IF NOT EXISTS public.ml_pipeline_state (
    id smallint NOT NULL DEFAULT 1,
    active_revision integer NOT NULL DEFAULT 0,
    candidate_revision integer,
    candidate_mode text NOT NULL DEFAULT 'off',
    version integer NOT NULL DEFAULT 0,
    updated_by text,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ml_pipeline_state_pkey PRIMARY KEY (id),
    CONSTRAINT ml_pipeline_state_single CHECK (id = 1),
    CONSTRAINT ml_pipeline_state_mode_check CHECK (candidate_mode IN ('off', 'shadow', 'review'))
);
INSERT INTO public.ml_pipeline_state (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.job_outbox
    ADD COLUMN IF NOT EXISTS ml_profile_revision integer NOT NULL DEFAULT 0;

-- Counts and timings only, never document text or values.
CREATE TABLE IF NOT EXISTS public.document_ml_runs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    document_id uuid NOT NULL,
    user_id text NOT NULL,
    revision integer NOT NULL,
    stage text NOT NULL,
    implementation_id text NOT NULL,
    artifact_digest text,
    reason text,
    fields_total integer NOT NULL,
    accepted integer NOT NULL,
    review integer NOT NULL,
    duration_ms integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT document_ml_runs_pkey PRIMARY KEY (id),
    CONSTRAINT document_ml_runs_stage_check CHECK (stage IN ('active', 'shadow', 'review', 'fallback')),
    CONSTRAINT document_ml_runs_document_id_fkey FOREIGN KEY (document_id)
        REFERENCES public.documents(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS document_ml_runs_document_idx
    ON public.document_ml_runs (document_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.ml_field_suggestions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    document_id uuid NOT NULL,
    user_id text NOT NULL,
    field_key text NOT NULL,
    value_text text NOT NULL,
    confidence real NOT NULL,
    page integer NOT NULL,
    x0 real NOT NULL,
    y0 real NOT NULL,
    x1 real NOT NULL,
    y1 real NOT NULL,
    revision integer NOT NULL,
    implementation_id text NOT NULL,
    status text NOT NULL DEFAULT 'pending',
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    decided_at timestamp with time zone,
    CONSTRAINT ml_field_suggestions_pkey PRIMARY KEY (id),
    CONSTRAINT ml_field_suggestions_field_uidx UNIQUE (document_id, field_key),
    CONSTRAINT ml_field_suggestions_status_check CHECK (status IN ('pending', 'accepted', 'rejected')),
    CONSTRAINT ml_field_suggestions_document_id_fkey FOREIGN KEY (document_id)
        REFERENCES public.documents(id) ON DELETE CASCADE
);
ALTER TABLE public.ml_field_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ml_field_suggestions FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS ml_field_suggestions_tenant_isolation ON public.ml_field_suggestions;
CREATE POLICY ml_field_suggestions_tenant_isolation ON public.ml_field_suggestions
    USING (user_id = current_setting('app.tenant_id', true))
    WITH CHECK (user_id = current_setting('app.tenant_id', true));
