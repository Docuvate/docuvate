ALTER TABLE public.user_preferences
  ADD COLUMN IF NOT EXISTS labels_view text
  CONSTRAINT user_preferences_labels_view_check CHECK (labels_view IN ('cards', 'list')),
  ADD COLUMN IF NOT EXISTS schemas_view text
  CONSTRAINT user_preferences_schemas_view_check CHECK (schemas_view IN ('cards', 'list')),
  ADD COLUMN IF NOT EXISTS connectors_view text
  CONSTRAINT user_preferences_connectors_view_check CHECK (connectors_view IN ('cards', 'list')),
  ADD COLUMN IF NOT EXISTS connector_sides text[]
  CONSTRAINT user_preferences_connector_sides_check
  CHECK (connector_sides <@ ARRAY['source', 'sink']::text[]);
