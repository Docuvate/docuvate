ALTER TABLE public.user_preferences
  DROP COLUMN IF EXISTS connector_sides,
  DROP COLUMN IF EXISTS connectors_view,
  DROP COLUMN IF EXISTS schemas_view,
  DROP COLUMN IF EXISTS labels_view;
