-- Accounts (workspaces). The account id is the id of its owner, so every existing user already is
-- the owner of a personal account and no data has to move. A row in account_members puts a user
-- into somebody else's account; the user then works on that account's data.
CREATE TABLE IF NOT EXISTS public.accounts (
  id text PRIMARY KEY REFERENCES public."user"(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.account_members (
  user_id text PRIMARY KEY REFERENCES public."user"(id) ON DELETE CASCADE,
  account_id text NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin', 'member')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT account_members_not_self CHECK (user_id <> account_id)
);
CREATE INDEX IF NOT EXISTS account_members_account_idx
  ON public.account_members (account_id);

-- An invitation either opens a new workspace (both null) or adds the person to an account.
ALTER TABLE public.user_invitations
  ADD COLUMN IF NOT EXISTS account_id text REFERENCES public."user"(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS account_role text CHECK (account_role IN ('admin', 'member'));
CREATE INDEX IF NOT EXISTS user_invitations_account_idx
  ON public.user_invitations (account_id)
  WHERE account_id IS NOT NULL;
