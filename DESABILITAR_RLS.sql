-- ============================================
-- DESABILITAR RLS TEMPORARIAMENTE
-- Execute este comando para permitir inserções
-- ============================================

ALTER TABLE public.short_urls DISABLE ROW LEVEL SECURITY;

-- Verificar se foi desabilitado
SELECT 
    tablename,
    rowsecurity
FROM pg_tables 
WHERE tablename = 'short_urls';

-- Deve retornar rowsecurity = false
