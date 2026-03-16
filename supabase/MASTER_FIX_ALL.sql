-- ==============================================================================
-- SCRIPT DE CORREÇÃO GERAL (MASTER FIX)
-- Execute este script COMPLETO no SQL Editor do Supabase para corrigir todos os erros.
-- ==============================================================================

-- 1. CORRIGIR TABELA DE NOTIFICAÇÕES (Erro: net::ERR_ABORTED ... task_notifications)
CREATE TABLE IF NOT EXISTS public.task_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.task_notifications ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'task_notifications' AND policyname = 'task_notifications_select') THEN
        CREATE POLICY "task_notifications_select" ON public.task_notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'task_notifications' AND policyname = 'task_notifications_update') THEN
        CREATE POLICY "task_notifications_update" ON public.task_notifications FOR UPDATE TO authenticated USING (user_id = auth.uid());
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'task_notifications' AND policyname = 'task_notifications_insert_self') THEN
        CREATE POLICY "task_notifications_insert_self" ON public.task_notifications FOR INSERT TO authenticated WITH CHECK (true);
    END IF;
END $$;


-- 2. CORRIGIR CONFIGURAÇÕES DO S3 (Erro: Resolved credential object is not valid)
-- Vamos garantir que a tabela system_settings use o formato CHAVE-VALOR (Key-Value)
-- e remover colunas antigas que podem estar causando confusão.

-- Remover colunas antigas se existirem
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'system_settings' AND column_name = 'storage_s3_endpoint') THEN
        ALTER TABLE public.system_settings DROP COLUMN storage_s3_endpoint;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'system_settings' AND column_name = 'storage_s3_region') THEN
        ALTER TABLE public.system_settings DROP COLUMN storage_s3_region;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'system_settings' AND column_name = 'storage_s3_bucket') THEN
        ALTER TABLE public.system_settings DROP COLUMN storage_s3_bucket;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'system_settings' AND column_name = 'storage_s3_base_path') THEN
        ALTER TABLE public.system_settings DROP COLUMN storage_s3_base_path;
    END IF;
END $$;

-- Garantir que a tabela existe com a estrutura correta (Key-Value)
CREATE TABLE IF NOT EXISTS public.system_settings (
    key TEXT PRIMARY KEY,
    value TEXT,
    description TEXT,
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Inserir/Atualizar as configurações do Backblaze S3
INSERT INTO public.system_settings (key, value, description) VALUES
('storage_s3_endpoint', 'https://s3.us-east-005.backblazeb2.com', 'Endpoint do Backblaze S3'),
('storage_s3_region', 'us-east-005', 'Região do Bucket'),
('storage_s3_bucket', 'gestao-steck', 'Nome do Bucket'),
('storage_s3_base_path', '', 'Caminho base dentro do bucket (opcional)')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Garantir tabela de segredos para as chaves
CREATE TABLE IF NOT EXISTS public.system_secrets (
    key_name TEXT PRIMARY KEY,
    key_value TEXT NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.system_secrets ENABLE ROW LEVEL SECURITY;

-- Inserir chaves de acesso (Substitua se necessário)
INSERT INTO public.system_secrets (key_name, key_value) VALUES 
('storage_s3_access_key', '005643456443e530000000004'),  -- B2_KEY_ID
('storage_s3_secret_key', 'K0058Z/Qvu0mzhjeRVi5F3ziX+JBvhw') -- B2_APPLICATION_KEY
ON CONFLICT (key_name) DO UPDATE SET key_value = EXCLUDED.key_value;


-- 3. ATUALIZAR A FUNÇÃO RPC (Para ler do formato correto)
CREATE OR REPLACE FUNCTION get_s3_storage_config()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_endpoint TEXT;
    v_region TEXT;
    v_bucket TEXT;
    v_base_path TEXT;
    v_access_key TEXT;
    v_secret_key TEXT;
BEGIN
    -- Busca configs públicas (agora na tabela KV)
    SELECT value INTO v_endpoint FROM public.system_settings WHERE key = 'storage_s3_endpoint';
    SELECT value INTO v_region FROM public.system_settings WHERE key = 'storage_s3_region';
    SELECT value INTO v_bucket FROM public.system_settings WHERE key = 'storage_s3_bucket';
    SELECT value INTO v_base_path FROM public.system_settings WHERE key = 'storage_s3_base_path';

    -- Busca chaves secretas
    SELECT key_value INTO v_access_key FROM public.system_secrets WHERE key_name = 'storage_s3_access_key';
    SELECT key_value INTO v_secret_key FROM public.system_secrets WHERE key_name = 'storage_s3_secret_key';

    RETURN jsonb_build_object(
        'storage_s3_endpoint', v_endpoint,
        'storage_s3_region', v_region,
        'storage_s3_bucket', v_bucket,
        'storage_s3_base_path', COALESCE(v_base_path, ''),
        'storage_s3_access_key', v_access_key,
        'storage_s3_secret_key', v_secret_key
    );
END;
$$;

-- Permissões
GRANT SELECT ON public.system_settings TO authenticated;
GRANT SELECT ON public.system_settings TO anon;
