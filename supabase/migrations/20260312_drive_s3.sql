-- Tabela de Configurações Públicas
CREATE TABLE IF NOT EXISTS public.system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    storage_s3_endpoint TEXT,
    storage_s3_region TEXT,
    storage_s3_bucket TEXT,
    storage_s3_base_path TEXT,
    -- Adicione outros campos de configuração do sistema se necessário
    site_title TEXT,
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de Segredos (Chaves de API)
CREATE TABLE IF NOT EXISTS public.system_secrets (
    key_name TEXT PRIMARY KEY,
    key_value TEXT NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Tabela de Arquivos do Drive (Metadados)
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
    status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
    -- client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL, -- Comentado pois a tabela clients não existe
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.system_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drive_files ENABLE ROW LEVEL SECURITY;

-- Função RPC para buscar configurações do S3 (Segura)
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
    -- Busca configs públicas
    SELECT storage_s3_endpoint, storage_s3_region, storage_s3_bucket, storage_s3_base_path
    INTO v_endpoint, v_region, v_bucket, v_base_path
    FROM public.system_settings
    LIMIT 1;

    -- Busca chaves secretas
    SELECT key_value INTO v_access_key FROM public.system_secrets WHERE key_name = 'storage_s3_access_key';
    SELECT key_value INTO v_secret_key FROM public.system_secrets WHERE key_name = 'storage_s3_secret_key';

    RETURN jsonb_build_object(
        'storage_s3_endpoint', v_endpoint,
        'storage_s3_region', v_region,
        'storage_s3_bucket', v_bucket,
        'storage_s3_base_path', v_base_path,
        'storage_s3_access_key', v_access_key,
        'storage_s3_secret_key', v_secret_key
    );
END;
$$;
