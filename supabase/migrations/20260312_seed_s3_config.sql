-- INSERIR CONFIGURAÇÕES INICIAIS DO S3/BACKBLAZE
-- Execute este script no SQL Editor do Supabase para corrigir o erro "Configuração S3 não encontrada"

-- 1. Limpar configurações antigas (opcional, para garantir estado limpo)
DELETE FROM public.system_settings;
DELETE FROM public.system_secrets WHERE key_name IN ('storage_s3_access_key', 'storage_s3_secret_key');

-- 2. Inserir Configurações Públicas (Endpoint, Bucket, Região)
INSERT INTO public.system_settings (storage_s3_endpoint, storage_s3_region, storage_s3_bucket, storage_s3_base_path)
VALUES (
    'https://s3.us-east-005.backblazeb2.com', -- B2_ENDPOINT
    'us-east-005',                            -- B2_REGION
    'gestao-steck',                           -- B2_BUCKET
    ''                                        -- Base path (opcional, deixe vazio se usar a raiz)
);

-- 3. Inserir Segredos (Chaves de API)
-- ATENÇÃO: Substitua pelos valores reais do seu .env se forem diferentes
INSERT INTO public.system_secrets (key_name, key_value) VALUES 
('storage_s3_access_key', '005643456443e530000000004'),  -- B2_KEY_ID
('storage_s3_secret_key', 'K0058Z/Qvu0mzhjeRVi5F3ziX+JBvhw'); -- B2_APPLICATION_KEY

-- 4. Garantir permissões de leitura para função RPC (caso não tenha)
GRANT SELECT ON public.system_settings TO authenticated;
GRANT SELECT ON public.system_settings TO anon;
-- Segredos não devem ser SELECT publicamente, apenas via função SECURITY DEFINER (já configurado no script anterior)
