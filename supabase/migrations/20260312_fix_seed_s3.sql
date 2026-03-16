-- CORREÇÃO DA TABELA system_settings E INSERÇÃO DE DADOS
-- Este script verifica se as colunas existem e as cria se necessário, depois insere os dados.

-- 1. Garantir que a tabela system_settings existe
CREATE TABLE IF NOT EXISTS public.system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Adicionar colunas se não existirem (Safe Alter)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'system_settings' AND column_name = 'storage_s3_endpoint') THEN
        ALTER TABLE public.system_settings ADD COLUMN storage_s3_endpoint TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'system_settings' AND column_name = 'storage_s3_region') THEN
        ALTER TABLE public.system_settings ADD COLUMN storage_s3_region TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'system_settings' AND column_name = 'storage_s3_bucket') THEN
        ALTER TABLE public.system_settings ADD COLUMN storage_s3_bucket TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'system_settings' AND column_name = 'storage_s3_base_path') THEN
        ALTER TABLE public.system_settings ADD COLUMN storage_s3_base_path TEXT;
    END IF;
    -- Adicione outros campos de configuração do sistema se necessário
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'system_settings' AND column_name = 'site_title') THEN
        ALTER TABLE public.system_settings ADD COLUMN site_title TEXT;
    END IF;
END $$;

-- 3. Limpar configurações antigas
DELETE FROM public.system_settings;
DELETE FROM public.system_secrets WHERE key_name IN ('storage_s3_access_key', 'storage_s3_secret_key');

-- 4. Inserir Configurações Públicas
INSERT INTO public.system_settings (storage_s3_endpoint, storage_s3_region, storage_s3_bucket, storage_s3_base_path)
VALUES (
    'https://s3.us-east-005.backblazeb2.com', -- B2_ENDPOINT
    'us-east-005',                            -- B2_REGION
    'gestao-steck',                           -- B2_BUCKET
    ''                                        -- Base path
);

-- 5. Garantir que a tabela system_secrets existe
CREATE TABLE IF NOT EXISTS public.system_secrets (
    key_name TEXT PRIMARY KEY,
    key_value TEXT NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Inserir Segredos
INSERT INTO public.system_secrets (key_name, key_value) VALUES 
('storage_s3_access_key', '005643456443e530000000004'),  -- B2_KEY_ID
('storage_s3_secret_key', 'K0058Z/Qvu0mzhjeRVi5F3ziX+JBvhw'); -- B2_APPLICATION_KEY

-- 7. Garantir permissões
GRANT SELECT ON public.system_settings TO authenticated;
GRANT SELECT ON public.system_settings TO anon;
