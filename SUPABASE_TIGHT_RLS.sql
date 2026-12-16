-- ============================================================================
-- YOGI CLOUD (KX VAULT) — IRONCLAD PER-USER ISOLATION & WHITELIST RLS
-- Run this ONCE in Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Normalize any existing email rows to lowercase so no file is lost
UPDATE public.vault_files
SET uploaded_by = lower(trim(uploaded_by))
WHERE uploaded_by IS NOT NULL;

UPDATE public.vault_albums
SET created_by = lower(trim(created_by))
WHERE created_by IS NOT NULL;

-- 2. Strict Whitelist Function (Only Yogi Sir + Kartik allowed)
CREATE OR REPLACE FUNCTION public.is_vault_authorized()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT lower(coalesce(auth.jwt() ->> 'email', '')) IN (
    'yogysharma1991@gmail.com',
    'kartix.edge@gmail.com',
    'kartik421kartik@gmail.com'
  );
$$;

-- 3. Enable RLS on both tables
ALTER TABLE public.vault_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vault_albums ENABLE ROW LEVEL SECURITY;

-- 4. Drop any old broad policies on vault_files & vault_albums
DO $$
DECLARE p RECORD;
BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'vault_files' LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.vault_files', p.policyname);
  END LOOP;
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'vault_albums' LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.vault_albums', p.policyname);
  END LOOP;
END $$;

-- 5. Strict Per-User Policies on vault_files (Sir sees ONLY Sir's files; Kartik sees ONLY Kartik's files)
CREATE POLICY "vault_files_select_own" ON public.vault_files
  FOR SELECT TO authenticated
  USING (public.is_vault_authorized() AND lower(uploaded_by) = lower(auth.jwt() ->> 'email'));

CREATE POLICY "vault_files_insert_own" ON public.vault_files
  FOR INSERT TO authenticated
  WITH CHECK (public.is_vault_authorized() AND lower(uploaded_by) = lower(auth.jwt() ->> 'email'));

CREATE POLICY "vault_files_update_own" ON public.vault_files
  FOR UPDATE TO authenticated
  USING (public.is_vault_authorized() AND lower(uploaded_by) = lower(auth.jwt() ->> 'email'))
  WITH CHECK (public.is_vault_authorized() AND lower(uploaded_by) = lower(auth.jwt() ->> 'email'));

CREATE POLICY "vault_files_delete_own" ON public.vault_files
  FOR DELETE TO authenticated
  USING (public.is_vault_authorized() AND lower(uploaded_by) = lower(auth.jwt() ->> 'email'));

-- 6. Strict Per-User Policies on vault_albums
CREATE POLICY "vault_albums_select_own" ON public.vault_albums
  FOR SELECT TO authenticated
  USING (public.is_vault_authorized() AND lower(created_by) = lower(auth.jwt() ->> 'email'));

CREATE POLICY "vault_albums_insert_own" ON public.vault_albums
  FOR INSERT TO authenticated
  WITH CHECK (public.is_vault_authorized() AND lower(created_by) = lower(auth.jwt() ->> 'email'));

CREATE POLICY "vault_albums_update_own" ON public.vault_albums
  FOR UPDATE TO authenticated
  USING (public.is_vault_authorized() AND lower(created_by) = lower(auth.jwt() ->> 'email'))
  WITH CHECK (public.is_vault_authorized() AND lower(created_by) = lower(auth.jwt() ->> 'email'));

CREATE POLICY "vault_albums_delete_own" ON public.vault_albums
  FOR DELETE TO authenticated
  USING (public.is_vault_authorized() AND lower(created_by) = lower(auth.jwt() ->> 'email'));

-- 7. Strict Per-User Folder Isolation on Private Storage Bucket (vault-docs)
DO $$
DECLARE p RECORD;
BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname ILIKE '%vault%' LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', p.policyname);
  END LOOP;
END $$;

CREATE POLICY "vault_docs_select_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'vault-docs'
    AND public.is_vault_authorized()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "vault_docs_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'vault-docs'
    AND public.is_vault_authorized()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "vault_docs_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'vault-docs'
    AND public.is_vault_authorized()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
