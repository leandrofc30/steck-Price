-- CORREÇÃO DEFINITIVA: Usar system_settings como Key-Value (Estrutura Original)
-- Este script remove as colunas adicionadas incorretamente e insere as configs como linhas.

-- 1. Limpar colunas adicionadas incorretamente (se existirem)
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
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'system_settings' AND column_name = 'site_title') THEN
        ALTER TABLE public.system_settings DROP COLUMN site_title;
    END IF;
END $$;

-- 2. Inserir Configurações S3 como Linhas (Key-Value)
INSERT INTO public.system_settings (key, value, description) VALUES
('storage_s3_endpoint', 'https://s3.us-east-005.backblazeb2.com', 'Endpoint do Backblaze S3'),
('storage_s3_region', 'us-east-005', 'Região do Bucket'),
('storage_s3_bucket', 'gestao-steck', 'Nome do Bucket'),
('storage_s3_base_path', '', 'Caminho base dentro do bucket (opcional)')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- 3. Atualizar a Função RPC para ler do formato Key-Value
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

    -- Busca chaves secretas (continua na tabela de segredos, pois system_settings é pública)
    -- Nota: Se system_secrets não existir, vamos criar aqui para garantir
    -- (Mas idealmente já foi criada nos scripts anteriores)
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
