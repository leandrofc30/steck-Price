-- ============================================
-- FORÇAR CRIAÇÃO NO SCHEMA PUBLIC
-- Execute este script se o erro persistir
-- ============================================

-- Deletar a tabela se existir em outro schema
DROP TABLE IF EXISTS short_urls CASCADE;

-- Criar explicitamente no schema public
CREATE TABLE public.short_urls (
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

-- Criar índices
CREATE INDEX idx_short_urls_short_code ON public.short_urls(short_code);
CREATE INDEX idx_short_urls_created_at ON public.short_urls(created_at DESC);

-- Habilitar RLS
ALTER TABLE public.short_urls ENABLE ROW LEVEL SECURITY;

-- Remover políticas antigas se existirem
DROP POLICY IF EXISTS "select_authenticated" ON public.short_urls;
DROP POLICY IF EXISTS "insert_authenticated" ON public.short_urls;
DROP POLICY IF EXISTS "update_authenticated" ON public.short_urls;
DROP POLICY IF EXISTS "delete_authenticated" ON public.short_urls;
DROP POLICY IF EXISTS "select_public" ON public.short_urls;

-- Criar políticas
CREATE POLICY "select_authenticated" ON public.short_urls
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "insert_authenticated" ON public.short_urls
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "update_authenticated" ON public.short_urls
  FOR UPDATE TO authenticated
  USING (true);

CREATE POLICY "delete_authenticated" ON public.short_urls
  FOR DELETE TO authenticated
  USING (true);

CREATE POLICY "select_public" ON public.short_urls
  FOR SELECT TO anon
  USING (is_active = true AND (expires_at IS NULL OR expires_at > NOW()));

-- Criar função
CREATE OR REPLACE FUNCTION public.increment_url_clicks(url_code VARCHAR)
RETURNS void AS $$
BEGIN
  UPDATE public.short_urls
  SET clicks = clicks + 1
  WHERE short_code = url_code AND is_active = true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Verificar se foi criado corretamente
SELECT 'Tabela criada com sucesso no schema: ' || schemaname as resultado
FROM pg_tables 
WHERE tablename = 'short_urls';
