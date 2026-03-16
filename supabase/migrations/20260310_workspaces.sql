-- ============================================
-- WORKSPACES (multi-tenant: Steck, Schneider, etc.)
-- Execute no SQL Editor do Supabase
-- ============================================

-- 1. Tabela workspaces (empresas/clientes)
CREATE TABLE IF NOT EXISTS public.workspaces (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_workspaces_slug ON public.workspaces(slug);

-- 2. Tabela departments (departamentos por workspace)
CREATE TABLE IF NOT EXISTS public.departments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(workspace_id, slug)
);

CREATE INDEX IF NOT EXISTS idx_departments_workspace ON public.departments(workspace_id);

-- 3. Tabela workspace_members (acesso por empresa e papel)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_type t JOIN pg_catalog.pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'workspace_role' AND n.nspname = 'public') THEN
    CREATE TYPE public.workspace_role AS ENUM ('admin', 'member', 'viewer');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.workspace_members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.workspace_role NOT NULL DEFAULT 'member',
  department_ids UUID[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(workspace_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_workspace_members_workspace ON public.workspace_members(workspace_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_user ON public.workspace_members(user_id);

-- Garantir coluna department_ids em workspace_members (se a tabela já existia sem ela)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'workspace_members' AND column_name = 'department_ids') THEN
    ALTER TABLE public.workspace_members ADD COLUMN department_ids UUID[] DEFAULT '{}';
  END IF;
END $$;

-- 4. Adicionar workspace_id (e department_id) às tabelas existentes
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'tasks' AND column_name = 'workspace_id') THEN
    ALTER TABLE public.tasks ADD COLUMN workspace_id UUID REFERENCES public.workspaces(id) ON DELETE SET NULL;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'tasks' AND column_name = 'department_id') THEN
    ALTER TABLE public.tasks ADD COLUMN department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'drive_folders' AND column_name = 'workspace_id') THEN
    ALTER TABLE public.drive_folders ADD COLUMN workspace_id UUID REFERENCES public.workspaces(id) ON DELETE SET NULL;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'drive_files' AND column_name = 'workspace_id') THEN
    ALTER TABLE public.drive_files ADD COLUMN workspace_id UUID REFERENCES public.workspaces(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_tasks_workspace ON public.tasks(workspace_id);
CREATE INDEX IF NOT EXISTS idx_tasks_department ON public.tasks(department_id);
CREATE INDEX IF NOT EXISTS idx_drive_folders_workspace ON public.drive_folders(workspace_id);
CREATE INDEX IF NOT EXISTS idx_drive_files_workspace ON public.drive_files(workspace_id);

-- Garantir coluna settings em workspaces (se a tabela já existia sem ela)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'workspaces' AND column_name = 'settings') THEN
    ALTER TABLE public.workspaces ADD COLUMN settings JSONB DEFAULT '{}';
  END IF;
END $$;

-- 5. Seed: workspaces Steck e Schneider (insere se não existir por slug)
INSERT INTO public.workspaces (id, name, slug, settings) VALUES
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'Steck', 'steck', '{}'),
  ('a0000000-0000-4000-8000-000000000002'::uuid, 'Schneider', 'schneider', '{}')
ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, settings = EXCLUDED.settings;

-- 6. Seed: departamentos (usa id do workspace pelo slug, para funcionar mesmo se o id não for o fixo)
INSERT INTO public.departments (workspace_id, name, slug)
SELECT w.id, 'Manutenção', 'manutencao'
FROM public.workspaces w WHERE w.slug = 'steck'
AND NOT EXISTS (SELECT 1 FROM public.departments d WHERE d.workspace_id = w.id AND d.slug = 'manutencao');
INSERT INTO public.departments (workspace_id, name, slug)
SELECT w.id, 'TI', 'ti'
FROM public.workspaces w WHERE w.slug = 'steck'
AND NOT EXISTS (SELECT 1 FROM public.departments d WHERE d.workspace_id = w.id AND d.slug = 'ti');
INSERT INTO public.departments (workspace_id, name, slug)
SELECT w.id, 'Recursos Humanos', 'rh'
FROM public.workspaces w WHERE w.slug = 'steck'
AND NOT EXISTS (SELECT 1 FROM public.departments d WHERE d.workspace_id = w.id AND d.slug = 'rh');
INSERT INTO public.departments (workspace_id, name, slug)
SELECT w.id, 'Financeiro', 'financeiro'
FROM public.workspaces w WHERE w.slug = 'steck'
AND NOT EXISTS (SELECT 1 FROM public.departments d WHERE d.workspace_id = w.id AND d.slug = 'financeiro');
INSERT INTO public.departments (workspace_id, name, slug)
SELECT w.id, 'Compras', 'compras'
FROM public.workspaces w WHERE w.slug = 'steck'
AND NOT EXISTS (SELECT 1 FROM public.departments d WHERE d.workspace_id = w.id AND d.slug = 'compras');
INSERT INTO public.departments (workspace_id, name, slug)
SELECT w.id, 'Geral', 'geral'
FROM public.workspaces w WHERE w.slug = 'steck'
AND NOT EXISTS (SELECT 1 FROM public.departments d WHERE d.workspace_id = w.id AND d.slug = 'geral');

INSERT INTO public.departments (workspace_id, name, slug)
SELECT w.id, 'Manutenção', 'manutencao'
FROM public.workspaces w WHERE w.slug = 'schneider'
AND NOT EXISTS (SELECT 1 FROM public.departments d WHERE d.workspace_id = w.id AND d.slug = 'manutencao');
INSERT INTO public.departments (workspace_id, name, slug)
SELECT w.id, 'TI', 'ti'
FROM public.workspaces w WHERE w.slug = 'schneider'
AND NOT EXISTS (SELECT 1 FROM public.departments d WHERE d.workspace_id = w.id AND d.slug = 'ti');
INSERT INTO public.departments (workspace_id, name, slug)
SELECT w.id, 'Recursos Humanos', 'rh'
FROM public.workspaces w WHERE w.slug = 'schneider'
AND NOT EXISTS (SELECT 1 FROM public.departments d WHERE d.workspace_id = w.id AND d.slug = 'rh');
INSERT INTO public.departments (workspace_id, name, slug)
SELECT w.id, 'Financeiro', 'financeiro'
FROM public.workspaces w WHERE w.slug = 'schneider'
AND NOT EXISTS (SELECT 1 FROM public.departments d WHERE d.workspace_id = w.id AND d.slug = 'financeiro');
INSERT INTO public.departments (workspace_id, name, slug)
SELECT w.id, 'Compras', 'compras'
FROM public.workspaces w WHERE w.slug = 'schneider'
AND NOT EXISTS (SELECT 1 FROM public.departments d WHERE d.workspace_id = w.id AND d.slug = 'compras');
INSERT INTO public.departments (workspace_id, name, slug)
SELECT w.id, 'Geral', 'geral'
FROM public.workspaces w WHERE w.slug = 'schneider'
AND NOT EXISTS (SELECT 1 FROM public.departments d WHERE d.workspace_id = w.id AND d.slug = 'geral');

-- 7. Migrar dados existentes: atribuir workspace Steck (por slug) a tasks/drive sem workspace_id
UPDATE public.tasks SET workspace_id = (SELECT id FROM public.workspaces WHERE slug = 'steck' LIMIT 1) WHERE workspace_id IS NULL;
UPDATE public.drive_folders SET workspace_id = (SELECT id FROM public.workspaces WHERE slug = 'steck' LIMIT 1) WHERE workspace_id IS NULL;
UPDATE public.drive_files SET workspace_id = (SELECT id FROM public.workspaces WHERE slug = 'steck' LIMIT 1) WHERE workspace_id IS NULL;

-- 8. Inserir todos os usuários de profiles como membros do workspace Steck
-- Remove constraint antiga que pode rejeitar 'member' (ex.: check com valores diferentes)
ALTER TABLE public.workspace_members DROP CONSTRAINT IF EXISTS workspace_members_role_check;
INSERT INTO public.workspace_members (workspace_id, user_id, role)
SELECT (SELECT id FROM public.workspaces WHERE slug = 'steck' LIMIT 1), p.id, 'member'::public.workspace_role
FROM public.profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM public.workspace_members wm
  WHERE wm.workspace_id = (SELECT id FROM public.workspaces WHERE slug = 'steck' LIMIT 1) AND wm.user_id = p.id
)
ON CONFLICT (workspace_id, user_id) DO NOTHING;

-- 9. RLS
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;

-- Habilitar RLS em tasks e drive (se já tiver outras políticas, pode ser necessário ajustar)
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drive_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drive_files ENABLE ROW LEVEL SECURITY;

-- Workspaces: usuários autenticados veem workspaces em que são membros
DROP POLICY IF EXISTS "workspaces_select_members" ON public.workspaces;
CREATE POLICY "workspaces_select_members" ON public.workspaces FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = id AND wm.user_id = auth.uid()));

-- Departments: visíveis para quem é membro do workspace
DROP POLICY IF EXISTS "departments_select_by_workspace" ON public.departments;
CREATE POLICY "departments_select_by_workspace" ON public.departments FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = departments.workspace_id AND wm.user_id = auth.uid()));

-- Workspace members: cada usuário vê apenas suas próprias linhas (evita recursão na política)
DROP POLICY IF EXISTS "workspace_members_select" ON public.workspace_members;
CREATE POLICY "workspace_members_select" ON public.workspace_members FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Tasks: usuário só vê tarefas de workspaces em que é membro (e, se department_ids restrito, só daqueles departamentos)
DROP POLICY IF EXISTS "tasks_workspace_select" ON public.tasks;
CREATE POLICY "tasks_workspace_select" ON public.tasks FOR SELECT TO authenticated
  USING (
    workspace_id IS NULL
    OR EXISTS (
      SELECT 1 FROM public.workspace_members wm
      WHERE wm.workspace_id = tasks.workspace_id AND wm.user_id = auth.uid()
      AND (wm.department_ids = '{}' OR tasks.department_id = ANY(wm.department_ids) OR tasks.department_id IS NULL)
    )
  );

DROP POLICY IF EXISTS "tasks_workspace_insert" ON public.tasks;
CREATE POLICY "tasks_workspace_insert" ON public.tasks FOR INSERT TO authenticated
  WITH CHECK (
    workspace_id IS NULL
    OR EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = tasks.workspace_id AND wm.user_id = auth.uid() AND wm.role IN ('admin','member'))
  );

DROP POLICY IF EXISTS "tasks_workspace_update" ON public.tasks;
CREATE POLICY "tasks_workspace_update" ON public.tasks FOR UPDATE TO authenticated
  USING (
    workspace_id IS NULL
    OR EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = tasks.workspace_id AND wm.user_id = auth.uid() AND wm.role IN ('admin','member'))
  );

DROP POLICY IF EXISTS "tasks_workspace_delete" ON public.tasks;
CREATE POLICY "tasks_workspace_delete" ON public.tasks FOR DELETE TO authenticated
  USING (
    workspace_id IS NULL
    OR EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = tasks.workspace_id AND wm.user_id = auth.uid() AND wm.role IN ('admin','member'))
  );

-- Drive folders: por workspace
DROP POLICY IF EXISTS "drive_folders_workspace_select" ON public.drive_folders;
CREATE POLICY "drive_folders_workspace_select" ON public.drive_folders FOR SELECT TO authenticated
  USING (workspace_id IS NULL OR EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = drive_folders.workspace_id AND wm.user_id = auth.uid()));

DROP POLICY IF EXISTS "drive_folders_workspace_insert" ON public.drive_folders;
CREATE POLICY "drive_folders_workspace_insert" ON public.drive_folders FOR INSERT TO authenticated
  WITH CHECK (workspace_id IS NULL OR EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = drive_folders.workspace_id AND wm.user_id = auth.uid()));

DROP POLICY IF EXISTS "drive_folders_workspace_update" ON public.drive_folders;
CREATE POLICY "drive_folders_workspace_update" ON public.drive_folders FOR UPDATE TO authenticated
  USING (workspace_id IS NULL OR EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = drive_folders.workspace_id AND wm.user_id = auth.uid()));

DROP POLICY IF EXISTS "drive_folders_workspace_delete" ON public.drive_folders;
CREATE POLICY "drive_folders_workspace_delete" ON public.drive_folders FOR DELETE TO authenticated
  USING (workspace_id IS NULL OR EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = drive_folders.workspace_id AND wm.user_id = auth.uid()));

-- Drive files: por workspace
DROP POLICY IF EXISTS "drive_files_workspace_select" ON public.drive_files;
CREATE POLICY "drive_files_workspace_select" ON public.drive_files FOR SELECT TO authenticated
  USING (workspace_id IS NULL OR EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = drive_files.workspace_id AND wm.user_id = auth.uid()));

DROP POLICY IF EXISTS "drive_files_workspace_insert" ON public.drive_files;
CREATE POLICY "drive_files_workspace_insert" ON public.drive_files FOR INSERT TO authenticated
  WITH CHECK (workspace_id IS NULL OR EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = drive_files.workspace_id AND wm.user_id = auth.uid()));

DROP POLICY IF EXISTS "drive_files_workspace_update" ON public.drive_files;
CREATE POLICY "drive_files_workspace_update" ON public.drive_files FOR UPDATE TO authenticated
  USING (workspace_id IS NULL OR EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = drive_files.workspace_id AND wm.user_id = auth.uid()));

DROP POLICY IF EXISTS "drive_files_workspace_delete" ON public.drive_files;
CREATE POLICY "drive_files_workspace_delete" ON public.drive_files FOR DELETE TO authenticated
  USING (workspace_id IS NULL OR EXISTS (SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = drive_files.workspace_id AND wm.user_id = auth.uid()));

COMMENT ON TABLE public.workspaces IS 'Empresas/clientes (Steck, Schneider, etc.)';
COMMENT ON TABLE public.departments IS 'Departamentos por workspace';
COMMENT ON TABLE public.workspace_members IS 'Acesso de usuários a workspaces com role e restrição opcional por departamento';
