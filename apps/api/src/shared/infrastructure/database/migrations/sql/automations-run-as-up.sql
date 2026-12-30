-- The person whose rights an automation has: whoever last changed what it does or switched it on.
ALTER TABLE public.automations ADD COLUMN IF NOT EXISTS runs_as text;
UPDATE public.automations SET runs_as = created_by WHERE runs_as IS NULL;
ALTER TABLE public.automations ALTER COLUMN runs_as SET NOT NULL;
