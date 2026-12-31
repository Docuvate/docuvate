DO $$
DECLARE
  name text;
BEGIN
  FOR name IN SELECT tablename FROM pg_policies
               WHERE schemaname = 'public' AND policyname = 'tenant_isolation' LOOP
    EXECUTE format('DROP POLICY tenant_isolation ON public.%I', name);
    EXECUTE format('ALTER TABLE public.%I NO FORCE ROW LEVEL SECURITY', name);
    IF name <> ALL (ARRAY['document_embeddings', 'document_tag_suggestions', 'embedding_density_class_niw', 'embedding_density_correction', 'document_duplicate_candidates'])
       AND NOT EXISTS (SELECT 1 FROM pg_policies p WHERE p.schemaname = 'public' AND p.tablename = name) THEN
      EXECUTE format('ALTER TABLE public.%I DISABLE ROW LEVEL SECURITY', name);
    END IF;
  END LOOP;

  FOREACH name IN ARRAY ARRAY['embedding_density_class_niw', 'embedding_density_correction', 'document_duplicate_candidates'] LOOP
    EXECUTE format($p$CREATE POLICY %I ON public.%I
      USING (user_id = current_setting('app.tenant_id', true))$p$, name || '_tenant_isolation', name);
  END LOOP;
  FOREACH name IN ARRAY ARRAY['document_embeddings', 'document_tag_suggestions'] LOOP
    EXECUTE format($p$CREATE POLICY %1$I ON public.%2$I
      USING (EXISTS (SELECT 1 FROM public.documents d
        WHERE d.id = %2$I.document_id AND d.user_id = current_setting('app.tenant_id', true)))$p$,
      name || '_tenant_isolation', name);
  END LOOP;
END $$;

DROP FUNCTION public.outside_tenant();
