-- Manual structure blocks (headings, text blocks, images) drawn or corrected in the editor.
-- A block region is a document_regions row with role 'block'; this table holds its kind.
CREATE TABLE IF NOT EXISTS public.document_region_blocks (
  region_id uuid PRIMARY KEY REFERENCES public.document_regions(id) ON DELETE CASCADE,
  block_type text NOT NULL CHECK (block_type IN ('heading', 'text', 'image')),
  heading_level integer CHECK (heading_level IS NULL OR heading_level BETWEEN 1 AND 6)
);
