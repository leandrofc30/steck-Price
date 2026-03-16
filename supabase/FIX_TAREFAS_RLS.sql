-- ============================================
-- CORREÇÃO: Erro ao criar/listar tarefas (500)
-- Execute no SQL Editor do Supabase
-- ============================================
-- Garante colunas e membros para as políticas RLS não quebrarem.

-- 1. Colunas em tasks (se não existirem)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'tasks' AND column_name = 'workspace_id') THEN
    ALTER TABLE public.tasks ADD COLUMN workspace_id UUID REFERENCES public.workspaces(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'tasks' AND column_name = 'department_id') THEN
    ALTER TABLE public.tasks ADD COLUMN department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL;
  END IF;
END $$;

-- 2. Coluna em workspace_members (se não existir)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'workspace_members' AND column_name = 'department_ids') THEN
    ALTER TABLE public.workspace_members ADD COLUMN department_ids UUID[] DEFAULT '{}';
  END IF;
END $$;

-- 3. Remover constraint antiga de role se existir (evita erro ao inserir 'member')
ALTER TABLE public.workspace_members DROP CONSTRAINT IF EXISTS workspace_members_role_check;

-- 4. Inserir todos os usuários de profiles como membros do workspace Steck (para poder criar/ver tarefas)
INSERT INTO public.workspace_members (workspace_id, user_id, role)
SELECT (SELECT id FROM public.workspaces WHERE slug = 'steck' LIMIT 1), p.id, 'member'::public.workspace_role
FROM public.profiles p
WHERE (SELECT id FROM public.workspaces WHERE slug = 'steck' LIMIT 1) IS NOT NULL
AND NOT EXISTS (
  SELECT 1 FROM public.workspace_members wm
  WHERE wm.workspace_id = (SELECT id FROM public.workspaces WHERE slug = 'steck' LIMIT 1) AND wm.user_id = p.id
)
ON CONFLICT (workspace_id, user_id) DO NOTHING;

-- 5. (Opcional) Atualizar tarefas sem workspace para o workspace Steck
UPDATE public.tasks
SET workspace_id = (SELECT id FROM public.workspaces WHERE slug = 'steck' LIMIT 1)
WHERE workspace_id IS NULL AND (SELECT id FROM public.workspaces WHERE slug = 'steck' LIMIT 1) IS NOT NULL;
