-- Orin Supabase RLS Check & Hardening Template
-- Run in Supabase Dashboard > SQL Editor for project: btokxysmxvjsibprfjyi
-- IMPORTANT: Run Section 1 FIRST to confirm the exact table columns (e.g., user_id vs owner_id)
-- before uncommenting and running Section 2.

-- === Section 1: Inspect current schema, RLS state & policies ===
SELECT table_schema, table_name, column_name, data_type, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'chats'
ORDER BY ordinal_position;

SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public' AND tablename = 'chats';

SELECT policyname, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'chats';

-- === Section 2: Enable strict owner-only RLS (ONLY after confirming owner column name!) ===
-- Note: Orin stores settings & same-ID synced API keys inside public.chats (title = '__orin_settings__').
-- Without strict RLS, ANY signed-in user (or anon key) could read/overwrite another user's chats & keys!
--
-- ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
--
-- -- Example if your owner column is named `user_id` (uuid referencing auth.users(id)):
-- CREATE POLICY "chats_select_own" ON public.chats
--   FOR SELECT TO authenticated
--   USING (auth.uid() = user_id);
--
-- CREATE POLICY "chats_insert_own" ON public.chats
--   FOR INSERT TO authenticated
--   WITH CHECK (auth.uid() = user_id);
--
-- CREATE POLICY "chats_update_own" ON public.chats
--   FOR UPDATE TO authenticated
--   USING (auth.uid() = user_id)
--   WITH CHECK (auth.uid() = user_id);
--
-- CREATE POLICY "chats_delete_own" ON public.chats
--   FOR DELETE TO authenticated
--   USING (auth.uid() = user_id);
--
-- -- Ensure anon role has NO read/write policies on public.chats.
