-- ============================================
-- SCRIPT DE CRIAÇÃO DA TABELA SHORT_URLS
-- Execute este script no SQL Editor do Supabase
-- ============================================

-- 1. Criar a tabela
CREATE TABLE IF NOT EXISTS public.short_urls (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  short_code VARCHAR(50) UNIQUE NOT NULL,
  original_url TEXT NOT NULL,
  title VARCHAR(255),
  clicks INTEGER DEFAULT 0 NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  created_by UUID,
  expires_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT TRUE NOT NULL,
  
  CONSTRAINT short_code_length CHECK (char_length(short_code) >= 3)
);

-- 2. Criar índices para performance
CREATE INDEX IF NOT EXISTS idx_short_urls_short_code ON public.short_urls(short_code);
CREATE INDEX IF NOT EXISTS idx_short_urls_created_by ON public.short_urls(created_by);
CREATE INDEX IF NOT EXISTS idx_short_urls_created_at ON public.short_urls(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_short_urls_is_active ON public.short_urls(is_active);

-- 3. Habilitar RLS (Row Level Security)
ALTER TABLE public.short_urls ENABLE ROW LEVEL SECURITY;

-- 4. Remover políticas antigas se existirem
DROP POLICY IF EXISTS "Usuários autenticados podem visualizar URLs" ON public.short_urls;
DROP POLICY IF EXISTS "Usuários autenticados podem criar URLs" ON public.short_urls;
DROP POLICY IF EXISTS "Usuários podem atualizar suas URLs" ON public.short_urls;
DROP POLICY IF EXISTS "Usuários podem deletar suas URLs" ON public.short_urls;
DROP POLICY IF EXISTS "Acesso público para redirecionamento" ON public.short_urls;

-- 5. Criar políticas de segurança
-- Permitir que usuários autenticados vejam todas as URLs
CREATE POLICY "Usuários autenticados podem visualizar URLs"
  ON public.short_urls FOR SELECT
  TO authenticated
  USING (true);

-- Permitir que usuários autenticados criem URLs
CREATE POLICY "Usuários autenticados podem criar URLs"
  ON public.short_urls FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Permitir que usuários atualizem qualquer URL (simplificado)
CREATE POLICY "Usuários podem atualizar URLs"
  ON public.short_urls FOR UPDATE
  TO authenticated
  USING (true);

-- Permitir que usuários deletem qualquer URL (simplificado)
CREATE POLICY "Usuários podem deletar URLs"
  ON public.short_urls FOR DELETE
  TO authenticated
  USING (true);

-- Permitir acesso público para redirecionamento (sem autenticação)
CREATE POLICY "Acesso público para redirecionamento"
  ON public.short_urls FOR SELECT
  TO anon
  USING (is_active = true AND (expires_at IS NULL OR expires_at > NOW()));

-- 6. Criar função para incrementar cliques
CREATE OR REPLACE FUNCTION public.increment_url_clicks(url_code VARCHAR)
RETURNS void AS $$
BEGIN
  UPDATE public.short_urls
  SET clicks = clicks + 1
  WHERE short_code = url_code AND is_active = true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Comentários para documentação
COMMENT ON TABLE public.short_urls IS 'Armazena URLs encurtadas com estatísticas de uso';
COMMENT ON COLUMN public.short_urls.short_code IS 'Código único usado na URL curta (ex: abc123)';
COMMENT ON COLUMN public.short_urls.original_url IS 'URL original completa para redirecionamento';
COMMENT ON COLUMN public.short_urls.title IS 'Título descritivo opcional da URL';
COMMENT ON COLUMN public.short_urls.clicks IS 'Contador de quantas vezes a URL foi acessada';
COMMENT ON COLUMN public.short_urls.expires_at IS 'Data/hora de expiração opcional';
COMMENT ON COLUMN public.short_urls.is_active IS 'Flag para ativar/desativar a URL sem deletar';

-- ============================================
-- VERIFICAÇÃO
-- Execute esta query para confirmar que tudo foi criado:
-- ============================================
-- SELECT 
--   tablename, 
--   schemaname 
-- FROM pg_tables 
-- WHERE tablename = 'short_urls';
