/*
# Create tasks table (Phase 1 foundation, multi-user owner-scoped)

1. Plain-English summary
- Adds the first data table for VYRON AI's upcoming Task Management feature.
- Every task belongs to exactly one signed-in user. Users can only ever see
  and change their own tasks; nobody else's, and anonymous visitors nothing.
- The table ships now so the authentication foundation lands with real,
  owner-secured storage in place; the task UI is built next.

2. New Tables
- `tasks`
  - `id` (uuid, primary key, auto-generated)
  - `user_id` (uuid, NOT NULL, defaults to the signed-in user, references auth users; deletes cascade when an account is removed)
  - `title` (text, NOT NULL) — what the task is
  - `notes` (text, optional) — longer description
  - `status` (text, NOT NULL, default 'open', constrained to 'open' | 'in_progress' | 'completed')
  - `priority` (smallint, NOT NULL, default 2, constrained 1..3) — 1 high, 2 normal, 3 low
  - `due_at` (timestamptz, optional) — future reminder support
  - `completed_at` (timestamptz, optional) — set when status becomes 'completed'
  - `botpress_conversation_id` (text, optional) — links a task to the chat it came from (Phase 1b)
  - `created_at`, `updated_at` (timestamptz, NOT NULL, auto-managed)

3. Modified Tables
- None (first migration; database was empty).

4. Security
- Row level security ENABLED on `tasks` (deny-by-default).
- Four separate owner-scoped policies for the `authenticated` role only:
  SELECT, INSERT, UPDATE, DELETE — each checks `auth.uid() = user_id`.
- No `anon` policies: signed-out visitors have zero access.
- Grants limited to `authenticated` for exactly the operations used; the
  UPDATE grant is column-restricted so users cannot overwrite `user_id`,
  `created_at`, or the `botpress_conversation_id` link from the client.
- `service_role` granted SELECT for future server-side scheduler use.

5. Important notes
- `user_id` defaults to `auth.uid()` so clients never pass the owner explicitly.
- Indexes on (user_id, status) and (user_id, due_at) for fast list views
  and future reminder queries.
- `updated_at` is kept current by a trigger.
*/

CREATE TABLE IF NOT EXISTS public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  notes text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed')),
  priority smallint NOT NULL DEFAULT 2 CHECK (priority BETWEEN 1 AND 3),
  due_at timestamptz,
  completed_at timestamptz,
  botpress_conversation_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT title_not_empty CHECK (length(btrim(title)) > 0 AND length(title) <= 300)
);

CREATE INDEX IF NOT EXISTS tasks_user_status_idx ON public.tasks (user_id, status);
CREATE INDEX IF NOT EXISTS tasks_user_due_idx ON public.tasks (user_id, due_at);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tasks_set_updated_at ON public.tasks;
CREATE TRIGGER tasks_set_updated_at
BEFORE UPDATE ON public.tasks
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own tasks" ON public.tasks;
CREATE POLICY "Users can view own tasks"
ON public.tasks FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own tasks" ON public.tasks;
CREATE POLICY "Users can create own tasks"
ON public.tasks FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own tasks" ON public.tasks;
CREATE POLICY "Users can update own tasks"
ON public.tasks FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own tasks" ON public.tasks;
CREATE POLICY "Users can delete own tasks"
ON public.tasks FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

REVOKE ALL ON public.tasks FROM PUBLIC, anon;

GRANT SELECT, INSERT, DELETE ON public.tasks TO authenticated;
GRANT UPDATE (title, notes, status, priority, due_at, completed_at) ON public.tasks TO authenticated;
GRANT SELECT ON public.tasks TO service_role;
