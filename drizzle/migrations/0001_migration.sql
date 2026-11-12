CREATE TABLE public.member_progress (
  email text PRIMARY KEY CHECK (char_length(email) <= 255),
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.member_progress TO service_role;
ALTER TABLE public.member_progress ENABLE ROW LEVEL SECURITY;