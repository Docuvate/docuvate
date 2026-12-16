DROP TABLE IF EXISTS public.connector_oauth_apps;
ALTER TABLE public.sftp_pull_sync_state DROP COLUMN IF EXISTS cursor;
