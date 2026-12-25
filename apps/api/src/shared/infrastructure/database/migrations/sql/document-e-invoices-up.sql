CREATE TABLE IF NOT EXISTS public.document_e_invoices (
  document_id uuid PRIMARY KEY REFERENCES public.documents (id) ON DELETE CASCADE,
  invoice jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
