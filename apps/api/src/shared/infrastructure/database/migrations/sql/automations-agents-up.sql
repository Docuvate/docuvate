-- Automations (event, conditions, actions, question), their runs per document, and agents with
-- their orders. The owner is stored on automations and agents only; runs and jobs reach it through them.
CREATE TABLE IF NOT EXISTS public.automations (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id text NOT NULL,
    created_by text NOT NULL,
    name text NOT NULL,
    icon text NOT NULL DEFAULT 'workflow',
    enabled boolean NOT NULL DEFAULT false,
    definition jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT automations_pkey PRIMARY KEY (id),
    CONSTRAINT automations_name_check CHECK (char_length(name) BETWEEN 1 AND 80)
);
CREATE INDEX IF NOT EXISTS automations_user_id_idx ON public.automations (user_id, created_at);

-- One row per automation and document: an automation handles each document once.
CREATE TABLE IF NOT EXISTS public.automation_runs (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    automation_id uuid NOT NULL,
    document_id uuid NOT NULL,
    status text NOT NULL,
    log text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT automation_runs_pkey PRIMARY KEY (id),
    CONSTRAINT automation_runs_once_key UNIQUE (automation_id, document_id),
    CONSTRAINT automation_runs_automation_id_fkey
        FOREIGN KEY (automation_id) REFERENCES public.automations(id) ON DELETE CASCADE,
    CONSTRAINT automation_runs_document_id_fkey
        FOREIGN KEY (document_id) REFERENCES public.documents(id) ON DELETE CASCADE,
    CONSTRAINT automation_runs_status_check
        CHECK (status IN ('running', 'skipped', 'done', 'waiting', 'answered', 'failed'))
);
CREATE INDEX IF NOT EXISTS automation_runs_document_id_idx ON public.automation_runs (document_id);

CREATE TABLE IF NOT EXISTS public.agents (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    user_id text NOT NULL,
    name text NOT NULL,
    enabled boolean NOT NULL DEFAULT true,
    rights text NOT NULL DEFAULT 'suggest',
    -- 'folder' or 'label' with a deleted target means: sees nothing (never: sees everything).
    scope text NOT NULL DEFAULT 'all',
    folder_id uuid,
    tag_id uuid,
    token_id uuid NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT agents_pkey PRIMARY KEY (id),
    CONSTRAINT agents_token_id_key UNIQUE (token_id),
    CONSTRAINT agents_name_check CHECK (char_length(name) BETWEEN 1 AND 80),
    CONSTRAINT agents_rights_check CHECK (rights IN ('read', 'suggest', 'act')),
    CONSTRAINT agents_scope_check CHECK (scope IN ('all', 'folder', 'label')),
    CONSTRAINT agents_folder_id_fkey
        FOREIGN KEY (folder_id) REFERENCES public.folders(id) ON DELETE SET NULL,
    CONSTRAINT agents_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES public.tags(id) ON DELETE SET NULL,
    CONSTRAINT agents_token_id_fkey
        FOREIGN KEY (token_id) REFERENCES public.personal_access_tokens(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS agents_user_id_idx ON public.agents (user_id, created_at);

CREATE TABLE IF NOT EXISTS public.agent_jobs (
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    agent_id uuid NOT NULL,
    document_id uuid,
    automation_id uuid,
    order_text text NOT NULL,
    status text NOT NULL DEFAULT 'open',
    result text,
    created_at timestamptz NOT NULL DEFAULT now(),
    finished_at timestamptz,
    CONSTRAINT agent_jobs_pkey PRIMARY KEY (id),
    CONSTRAINT agent_jobs_agent_id_fkey
        FOREIGN KEY (agent_id) REFERENCES public.agents(id) ON DELETE CASCADE,
    CONSTRAINT agent_jobs_document_id_fkey
        FOREIGN KEY (document_id) REFERENCES public.documents(id) ON DELETE CASCADE,
    CONSTRAINT agent_jobs_automation_id_fkey
        FOREIGN KEY (automation_id) REFERENCES public.automations(id) ON DELETE SET NULL,
    CONSTRAINT agent_jobs_status_check
        CHECK (status IN ('open', 'review', 'done', 'rejected', 'failed'))
);
CREATE INDEX IF NOT EXISTS agent_jobs_agent_id_idx ON public.agent_jobs (agent_id, created_at DESC);

-- The person's time zone decides when a reminder leaves (7:00 there).
ALTER TABLE public.deadline_reminder_settings ADD COLUMN IF NOT EXISTS time_zone text;
