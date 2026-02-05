-- ============================================
-- COPIE E COLE ESTE SCRIPT COMPLETO NO SUPABASE
-- ============================================

-- Criar a tabela short_urls
CREATE TABLE IF NOT EXISTS short_urls (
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
CREATE INDEX IF NOT EXISTS idx_short_urls_short_code ON short_urls(short_code);
CREATE INDEX IF NOT EXISTS idx_short_urls_created_at ON short_urls(created_at DESC);

-- Habilitar RLS
ALTER TABLE short_urls ENABLE ROW LEVEL SECURITY;

-- Política: Usuários autenticados podem ver todas as URLs
CREATE POLICY "select_authenticated" ON short_urls
  FOR SELECT TO authenticated
  USING (true);

-- Política: Usuários autenticados podem criar URLs
CREATE POLICY "insert_authenticated" ON short_urls
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- Política: Usuários autenticados podem atualizar URLs
CREATE POLICY "update_authenticated" ON short_urls
  FOR UPDATE TO authenticated
  USING (true);

-- Política: Usuários autenticados podem deletar URLs
CREATE POLICY "delete_authenticated" ON short_urls
  FOR DELETE TO authenticated
  USING (true);

-- Política: Acesso público para redirecionamento
CREATE POLICY "select_public" ON short_urls
  FOR SELECT TO anon
  USING (is_active = true AND (expires_at IS NULL OR expires_at > NOW()));

-- Função para incrementar cliques
CREATE OR REPLACE FUNCTION increment_url_clicks(url_code VARCHAR)
RETURNS void AS $$
BEGIN
  UPDATE short_urls
  SET clicks = clicks + 1
  WHERE short_code = url_code AND is_active = true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
