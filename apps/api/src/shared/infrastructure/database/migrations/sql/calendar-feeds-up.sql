-- Private calendar subscription links (ICS). Only a SHA-256 hash of the token is stored; the
-- link is shown once when created. Looked up by hash from a public route, so no tenant RLS here:
-- the feed resolves the creator's current workspace on every fetch.
CREATE TABLE IF NOT EXISTS public.calendar_feeds (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id text NOT NULL,
    token_hash text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    last_fetched_at timestamp with time zone,
    CONSTRAINT calendar_feeds_pkey PRIMARY KEY (id),
    CONSTRAINT calendar_feeds_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES public."user"(id) ON DELETE CASCADE,
    CONSTRAINT calendar_feeds_token_hash_key UNIQUE (token_hash),
    CONSTRAINT calendar_feeds_user_id_key UNIQUE (user_id)
);
