-- ============================================
-- DESBLOQUEAR CRIAÇÃO E LISTAGEM DE TAREFAS
-- Execute no SQL Editor do Supabase
-- ============================================
-- Remove políticas de workspace em tasks e usa políticas simples:
-- qualquer usuário autenticado pode SELECT/INSERT/UPDATE/DELETE em tasks.

-- 1. Remover políticas atuais de tasks (workspace)
DROP POLICY IF EXISTS "tasks_workspace_select" ON public.tasks;
DROP POLICY IF EXISTS "tasks_workspace_insert" ON public.tasks;
DROP POLICY IF EXISTS "tasks_workspace_update" ON public.tasks;
DROP POLICY IF EXISTS "tasks_workspace_delete" ON public.tasks;

-- 2. Políticas simples: autenticado pode tudo em tasks
CREATE POLICY "tasks_authenticated_select"
  ON public.tasks FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "tasks_authenticated_insert"
  ON public.tasks FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "tasks_authenticated_update"
  ON public.tasks FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "tasks_authenticated_delete"
  ON public.tasks FOR DELETE TO authenticated
  USING (true);
