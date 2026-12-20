CREATE TABLE IF NOT EXISTS public.skillmirror_progress (
  session_hash TEXT PRIMARY KEY,
  snapshot JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
