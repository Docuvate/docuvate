DROP TABLE IF EXISTS public.ml_field_suggestions;
DROP TABLE IF EXISTS public.document_ml_runs;
ALTER TABLE public.job_outbox DROP COLUMN IF EXISTS ml_profile_revision;
DROP TABLE IF EXISTS public.ml_pipeline_state;
DROP TABLE IF EXISTS public.ml_pipeline_bindings;
DROP TABLE IF EXISTS public.ml_pipeline_profiles;
DROP FUNCTION IF EXISTS public.ml_pipeline_profile_immutable();
