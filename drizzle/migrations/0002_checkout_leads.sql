CREATE TABLE public.checkout_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  amount TEXT NOT NULL CHECK (amount IN ('27','47','77','100')),
  name TEXT,
  step_sent INT NOT NULL DEFAULT 0 CHECK (step_sent BETWEEN 0 AND 3),
  purchased_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX checkout_leads_email_idx ON public.checkout_leads (email);
CREATE INDEX checkout_leads_pending_idx ON public.checkout_leads (step_sent, created_at) WHERE purchased_at IS NULL;
GRANT ALL ON public.checkout_leads TO service_role;
ALTER TABLE public.checkout_leads ENABLE ROW LEVEL SECURITY;