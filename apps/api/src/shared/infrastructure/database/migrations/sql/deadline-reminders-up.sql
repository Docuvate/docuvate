-- E-mail reminders for deadlines: opt-in per person, and one row per reminder already sent so a
-- deadline is mailed once (several API replicas claim rows before sending).
CREATE TABLE IF NOT EXISTS public.deadline_reminder_settings (
    user_id text NOT NULL,
    enabled boolean NOT NULL DEFAULT false,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT deadline_reminder_settings_pkey PRIMARY KEY (user_id),
    CONSTRAINT deadline_reminder_settings_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES public."user"(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.deadline_reminders_sent (
    user_id text NOT NULL,
    document_id uuid NOT NULL,
    field_key text NOT NULL,
    deadline_date date NOT NULL,
    sent_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT deadline_reminders_sent_pkey PRIMARY KEY (user_id, document_id, field_key, deadline_date),
    CONSTRAINT deadline_reminders_sent_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES public."user"(id) ON DELETE CASCADE,
    CONSTRAINT deadline_reminders_sent_document_id_fkey
        FOREIGN KEY (document_id) REFERENCES public.documents(id) ON DELETE CASCADE
);
