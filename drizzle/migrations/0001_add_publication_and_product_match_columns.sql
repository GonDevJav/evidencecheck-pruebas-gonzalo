ALTER TABLE public.evaluations
  ADD COLUMN publication_status text,
  ADD COLUMN retraction_date text,
  ADD COLUMN retraction_note text,
  ADD COLUMN population text,
  ADD COLUMN study_setting text,
  ADD COLUMN product_match text,
  ADD COLUMN product_match_note text;