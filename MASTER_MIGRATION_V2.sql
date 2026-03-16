-- ==============================================================================
-- MASTER MIGRATION SCRIPT V2 - STECK GESTÃO
-- Este script recria TODA a estrutura necessária para o novo banco de dados Supabase.
-- Execute este arquivo INTEIRO no SQL Editor do Supabase.
-- ==============================================================================

-- 1. TIPOS ENUM (Se não existirem)
DO $$ BEGIN
    CREATE TYPE public.app_role AS ENUM ('super_admin', 'admin', 'gestor', 'membro', 'parceiro');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
    CREATE TYPE public.workspace_role AS ENUM ('admin', 'member', 'viewer');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 2. PERFIS DE USUÁRIO (PROFILES)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  role public.app_role DEFAULT 'membro'::public.app_role,
  status TEXT DEFAULT 'Pendente',
  avatar_url TEXT,
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Trigger para criar perfil automaticamente
CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS TRIGGER AS $$
DECLARE
  v_role public.app_role := 'membro';
  v_status TEXT := 'Pendente';
BEGIN
  -- Promoção automática para Super Admin
  IF new.email = 'leandro@mychooice.com' THEN
    v_role := 'super_admin';
    v_status := 'Ativo';
  END IF;

  INSERT INTO public.profiles (id, full_name, role, status)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', v_role, v_status);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 3. WORKSPACES E DEPARTAMENTOS
CREATE TABLE IF NOT EXISTS public.workspaces (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.departments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(workspace_id, slug)
);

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

-- Seed Workspaces
INSERT INTO public.workspaces (id, name, slug, settings) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'Steck', 'steck', '{}'),
  ('a0000000-0000-4000-8000-000000000002', 'Schneider', 'schneider', '{}')
ON CONFLICT (slug) DO NOTHING;

-- Seed Departments (Steck)
INSERT INTO public.departments (workspace_id, name, slug)
SELECT id, unnest(ARRAY['Manutenção', 'TI', 'Recursos Humanos', 'Financeiro', 'Compras', 'Geral']), unnest(ARRAY['manutencao', 'ti', 'rh', 'financeiro', 'compras', 'geral'])
FROM public.workspaces WHERE slug = 'steck'
ON CONFLICT (workspace_id, slug) DO NOTHING;

-- 4. TAREFAS (TASKS)
CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    observation TEXT,
    status TEXT DEFAULT 'Pendente',
    priority TEXT DEFAULT 'Média',
    department TEXT DEFAULT 'Geral', -- Legacy
    department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
    workspace_id UUID REFERENCES public.workspaces(id) ON DELETE SET NULL,
    due_date TIMESTAMPTZ,
    progress INTEGER DEFAULT 0,
    created_by UUID REFERENCES auth.users(id),
    assigned_to UUID[] DEFAULT '{}',
    tags TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.task_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE,
    author_id UUID REFERENCES auth.users(id),
    content TEXT NOT NULL,
    content_plain TEXT,
    is_edited BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.task_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    url TEXT,
    size TEXT,
    file_type TEXT,
    mime_type TEXT,
    created_by UUID REFERENCES auth.users(id),
    approval_status TEXT DEFAULT 'pending',
    version_number INTEGER DEFAULT 1,
    parent_id UUID REFERENCES public.task_attachments(id),
    is_latest BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.task_checklist_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    done BOOLEAN DEFAULT false,
    position INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.task_activity_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES auth.users(id),
    action TEXT NOT NULL,
    old_value JSONB,
    new_value JSONB,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.task_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE,
    comment_id UUID REFERENCES public.task_comments(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    message TEXT NOT NULL,
    read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.task_mentions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE,
    comment_id UUID REFERENCES public.task_comments(id) ON DELETE CASCADE,
    mentioned_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. DRIVE E ARQUIVOS
CREATE TABLE IF NOT EXISTS public.drive_folders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    icon TEXT DEFAULT 'folder',
    workspace_id UUID REFERENCES public.workspaces(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Inserir pasta padrão Tarefas
INSERT INTO public.drive_folders (name, icon) VALUES ('Tarefas', 'task_alt') ON CONFLICT (name) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.drive_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID REFERENCES public.workspaces(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    s3_key TEXT NOT NULL,
    folder_path TEXT[] DEFAULT '{}',
    size BIGINT,
    content_type TEXT,
    uploaded_by UUID REFERENCES auth.users(id),
    version_group_id UUID DEFAULT gen_random_uuid(),
    version_number INTEGER DEFAULT 1,
    status TEXT DEFAULT 'pending',
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 6. PRODUTOS E SCRAPING (COMPETITORS)
CREATE TABLE IF NOT EXISTS public.steck_products (
    sku TEXT PRIMARY KEY,
    name TEXT,
    price NUMERIC,
    price_andra NUMERIC,
    price_santil NUMERIC,
    category TEXT,
    image_url TEXT,
    url TEXT,
    status TEXT DEFAULT 'Ativo',
    seller_name TEXT DEFAULT 'Steck',
    last_price_check TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.scraping_configs (
    site_name TEXT PRIMARY KEY,
    base_url TEXT,
    search_url_pattern TEXT,
    selector_config JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    last_test_status TEXT,
    last_test_message TEXT,
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.product_site_mappings (
    sku TEXT,
    site_name TEXT,
    external_identifier TEXT,
    updated_at TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (sku, site_name)
);

-- 7. ENCURTADOR DE URL
CREATE TABLE IF NOT EXISTS public.short_urls (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  short_code VARCHAR(50) UNIQUE NOT NULL,
  original_url TEXT NOT NULL,
  title VARCHAR(255),
  clicks INTEGER DEFAULT 0 NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  created_by UUID,
  expires_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT TRUE NOT NULL
);

CREATE OR REPLACE FUNCTION public.increment_url_clicks(url_code VARCHAR) RETURNS void AS $$
BEGIN
  UPDATE public.short_urls SET clicks = clicks + 1 WHERE short_code = url_code AND is_active = true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. SYSTEM SETTINGS (KEY-VALUE)
CREATE TABLE IF NOT EXISTS public.system_settings (
    key TEXT PRIMARY KEY,
    value TEXT,
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.system_secrets (
    key_name TEXT PRIMARY KEY,
    key_value TEXT NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Seed System Settings
INSERT INTO public.system_settings (key, value, description) VALUES
('storage_s3_endpoint', 'https://s3.us-east-005.backblazeb2.com', 'Endpoint do Backblaze S3'),
('storage_s3_region', 'us-east-005', 'Região do Bucket'),
('storage_s3_bucket', 'gestao-steck', 'Nome do Bucket'),
('storage_s3_base_path', '', 'Caminho base dentro do bucket')
ON CONFLICT (key) DO NOTHING;

-- Seed Secrets (Substitua pelos reais se necessário)
INSERT INTO public.system_secrets (key_name, key_value) VALUES 
('storage_s3_access_key', '005643456443e530000000004'),
('storage_s3_secret_key', 'K0058Z/Qvu0mzhjeRVi5F3ziX+JBvhw')
ON CONFLICT (key_name) DO NOTHING;

CREATE OR REPLACE FUNCTION get_s3_storage_config() RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    v_endpoint TEXT; v_region TEXT; v_bucket TEXT; v_base_path TEXT; v_access_key TEXT; v_secret_key TEXT;
BEGIN
    SELECT value INTO v_endpoint FROM public.system_settings WHERE key = 'storage_s3_endpoint';
    SELECT value INTO v_region FROM public.system_settings WHERE key = 'storage_s3_region';
    SELECT value INTO v_bucket FROM public.system_settings WHERE key = 'storage_s3_bucket';
    SELECT value INTO v_base_path FROM public.system_settings WHERE key = 'storage_s3_base_path';
    SELECT key_value INTO v_access_key FROM public.system_secrets WHERE key_name = 'storage_s3_access_key';
    SELECT key_value INTO v_secret_key FROM public.system_secrets WHERE key_name = 'storage_s3_secret_key';
    RETURN jsonb_build_object(
        'storage_s3_endpoint', v_endpoint, 'storage_s3_region', v_region, 'storage_s3_bucket', v_bucket,
        'storage_s3_base_path', COALESCE(v_base_path, ''), 'storage_s3_access_key', v_access_key, 'storage_s3_secret_key', v_secret_key
    );
END;
$$;

-- 9. HABILITAR RLS (SEGURANÇA GERAL)
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.steck_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.short_urls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drive_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drive_folders ENABLE ROW LEVEL SECURITY;

-- 10. POLÍTICAS BÁSICAS (PERMISSIVA PARA INÍCIO - AJUSTE DEPOIS)
-- Para facilitar o desenvolvimento inicial e evitar erros de "Permission denied",
-- vamos criar políticas que permitem acesso a usuários autenticados.

CREATE POLICY "Authenticated users can do everything on tasks" ON public.tasks FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can do everything on task_comments" ON public.task_comments FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can do everything on task_attachments" ON public.task_attachments FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can do everything on task_checklist_items" ON public.task_checklist_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can do everything on task_activity_log" ON public.task_activity_log FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can do everything on task_notifications" ON public.task_notifications FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can do everything on task_mentions" ON public.task_mentions FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can do everything on steck_products" ON public.steck_products FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can do everything on scraping_configs" ON public.scraping_configs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can do everything on product_site_mappings" ON public.product_site_mappings FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can do everything on drive_folders" ON public.drive_folders FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can do everything on drive_files" ON public.drive_files FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can read settings" ON public.system_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "Anon users can read settings" ON public.system_settings FOR SELECT TO anon USING (true);

-- Short URLs (Políticas específicas já definidas no script original, mas reforçando)
CREATE POLICY "Authenticated users can do everything on short_urls" ON public.short_urls FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Public read short_urls" ON public.short_urls FOR SELECT TO anon USING (is_active = true);
