-- Queries that run for a tenant (app.tenant_id) reach only the rows of that tenant, whatever the query
-- itself asks for. Without a tenant (background work, administration) everything stays visible, except
-- for docuvate_rls_enforcer: an extension that uses this role brings its own policies for documents and
-- folders, which these must not widen.
-- document_text_chunks stays as it is: with a policy, PostgreSQL could not use the index of the full-text
-- search. Its queries join documents, which are bound here.
CREATE OR REPLACE FUNCTION public.outside_tenant() RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT COALESCE(current_setting('app.tenant_id', true), '') = ''
     AND current_user <> 'docuvate_rls_enforcer'
$$;

DROP POLICY IF EXISTS tenant_isolation ON public.documents;
CREATE POLICY tenant_isolation ON public.documents
  USING (current_user <> 'docuvate_rls_enforcer'
    AND ((SELECT public.outside_tenant()) OR user_id = current_setting('app.tenant_id', true)));
DROP POLICY IF EXISTS tenant_isolation ON public.folders;
CREATE POLICY tenant_isolation ON public.folders
  USING (current_user <> 'docuvate_rls_enforcer'
    AND ((SELECT public.outside_tenant()) OR user_id = current_setting('app.tenant_id', true)));

DO $$
DECLARE
  name text;
BEGIN
  FOREACH name IN ARRAY ARRAY['tags', 'embedding_density_class_niw', 'embedding_density_correction', 'document_duplicate_candidates'] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', name || '_tenant_isolation', name);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON public.%I', name);
    EXECUTE format($p$CREATE POLICY tenant_isolation ON public.%I
      USING ((SELECT public.outside_tenant()) OR user_id = current_setting('app.tenant_id', true))$p$, name);
  END LOOP;

  FOREACH name IN ARRAY ARRAY[
    'document_embeddings',
    'document_tag_suggestions',
    'document_e_invoices',
    'document_extraction_blocks',
    'document_extraction_images',
    'document_field_suggestion_decisions',
    'document_field_token_spans',
    'document_field_values',
    'document_layout_ir',
    'document_page_transforms',
    'document_regions',
    'document_tags',
    'extraction_field_confirmations',
    'extraction_field_corrections'
  ] LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', name || '_tenant_isolation', name);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation ON public.%I', name);
    EXECUTE format($p$CREATE POLICY tenant_isolation ON public.%1$I
      USING ((SELECT public.outside_tenant()) OR EXISTS (
        SELECT 1 FROM public.documents d
         WHERE d.id = %1$I.document_id AND d.user_id = current_setting('app.tenant_id', true)))$p$, name);
  END LOOP;

  FOR name IN SELECT tablename FROM pg_policies
               WHERE schemaname = 'public' AND policyname = 'tenant_isolation' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', name);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', name);
  END LOOP;
END $$;
