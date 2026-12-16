-- Mail connectors: a cursor per installation (what was imported up to where), and OAuth client
-- credentials for Google and Microsoft that an administrator enters in the app (encrypted).
ALTER TABLE public.sftp_pull_sync_state ADD COLUMN IF NOT EXISTS cursor text;

CREATE TABLE IF NOT EXISTS public.connector_oauth_apps (
  provider text PRIMARY KEY CHECK (provider IN ('gmail', 'outlook')),
  client_id text NOT NULL CHECK (char_length(client_id) BETWEEN 1 AND 500),
  client_secret_encrypted bytea NOT NULL,
  updated_by text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
