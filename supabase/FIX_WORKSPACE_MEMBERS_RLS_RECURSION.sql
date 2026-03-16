-- Corrige recursão infinita na política de workspace_members
-- Execute no SQL Editor do Supabase

-- Remove TODAS as políticas em workspace_members (evita recursão de qualquer nome)
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN (SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'workspace_members')
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.workspace_members', r.policyname);
  END LOOP;
END $$;

-- Política segura: usuário vê apenas suas próprias linhas (sem consultar a própria tabela)
CREATE POLICY "workspace_members_select" ON public.workspace_members
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());
