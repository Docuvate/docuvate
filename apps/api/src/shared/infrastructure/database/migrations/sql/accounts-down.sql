DROP INDEX IF EXISTS public.user_invitations_account_idx;
ALTER TABLE public.user_invitations DROP COLUMN IF EXISTS account_role;
ALTER TABLE public.user_invitations DROP COLUMN IF EXISTS account_id;
DROP TABLE IF EXISTS public.account_members;
DROP TABLE IF EXISTS public.accounts;
