CREATE TABLE public.evaluation_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  evaluation_id uuid NOT NULL REFERENCES public.evaluations(id) ON DELETE CASCADE,
  action text NOT NULL CHECK (action IN ('analyzed', 'confirmed', 'modified')),
  previous_verdict text,
  new_verdict text,
  reviewer_name text,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.evaluation_history TO service_role;

ALTER TABLE public.evaluation_history ENABLE ROW LEVEL SECURITY;

CREATE INDEX evaluation_history_evaluation_id_idx ON public.evaluation_history (evaluation_id);