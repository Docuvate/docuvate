-- Append-only record of security-relevant actions (administration, access tokens, sign-ins).
-- Instance-wide: read only by instance administrators through the API; no tenant data in it.
CREATE TABLE IF NOT EXISTS public.audit_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    occurred_at timestamp with time zone DEFAULT now() NOT NULL,
    actor_id text,
    actor_kind text NOT NULL,
    scope_id text,
    action text NOT NULL,
    target_type text,
    target_id text,
    outcome text NOT NULL,
    client_address text,
    CONSTRAINT audit_events_pkey PRIMARY KEY (id),
    CONSTRAINT audit_events_actor_kind_check CHECK (actor_kind IN ('user', 'token', 'service', 'system')),
    CONSTRAINT audit_events_outcome_check CHECK (outcome IN ('success', 'denied', 'failed'))
);

CREATE INDEX IF NOT EXISTS audit_events_occurred_at_idx ON public.audit_events (occurred_at DESC);
CREATE INDEX IF NOT EXISTS audit_events_actor_idx ON public.audit_events (actor_id, occurred_at DESC);

-- Rows cannot be changed; only the retention job may delete old rows (it sets docuvate.audit_retention).
CREATE OR REPLACE FUNCTION public.audit_events_append_only() RETURNS trigger
    LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' AND current_setting('docuvate.audit_retention', true) = 'on' THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'audit_events is append-only';
END
$$;

DROP TRIGGER IF EXISTS audit_events_append_only ON public.audit_events;
CREATE TRIGGER audit_events_append_only
    BEFORE UPDATE OR DELETE ON public.audit_events
    FOR EACH ROW EXECUTE FUNCTION public.audit_events_append_only();
