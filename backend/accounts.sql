BEGIN;
CREATE TABLE IF NOT EXISTS public.sm_students (
 id uuid PRIMARY KEY, email text UNIQUE NOT NULL, profile jsonb NOT NULL,
 password_hash text NOT NULL, state jsonb, revision integer NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS public.sm_sessions (
 token_hash text PRIMARY KEY, student_id uuid NOT NULL REFERENCES public.sm_students(id) ON DELETE CASCADE,
 expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS public.sm_careers (
 cache_key text PRIMARY KEY, curriculum jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
COMMIT;
