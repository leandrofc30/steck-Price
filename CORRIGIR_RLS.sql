-- ============================================
-- CORRIGIR POLÍTICAS RLS - EXECUTE NO SUPABASE
-- ============================================

-- 1. Remover todas as políticas antigas
DROP POLICY IF EXISTS "select_authenticated" ON public.short_urls;
DROP POLICY IF EXISTS "insert_authenticated" ON public.short_urls;
DROP POLICY IF EXISTS "update_authenticated" ON public.short_urls;
DROP POLICY IF EXISTS "delete_authenticated" ON public.short_urls;
DROP POLICY IF EXISTS "select_public" ON public.short_urls;
DROP POLICY IF EXISTS "Usuários autenticados podem visualizar URLs" ON public.short_urls;
DROP POLICY IF EXISTS "Usuários autenticados podem criar URLs" ON public.short_urls;
DROP POLICY IF EXISTS "Usuários podem atualizar URLs" ON public.short_urls;
DROP POLICY IF EXISTS "Usuários podem deletar URLs" ON public.short_urls;
DROP POLICY IF EXISTS "Acesso público para redirecionamento" ON public.short_urls;

-- 2. Criar políticas corretas e permissivas

-- Permitir SELECT para usuários autenticados
CREATE POLICY "authenticated_select_all"
ON public.short_urls
FOR SELECT
TO authenticated
USING (true);

-- Permitir INSERT para usuários autenticados (SEM RESTRIÇÕES)
CREATE POLICY "authenticated_insert_all"
ON public.short_urls
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Permitir UPDATE para usuários autenticados
CREATE POLICY "authenticated_update_all"
ON public.short_urls
FOR UPDATE
TO authenticated
USING (true)
WITH CHECK (true);

-- Permitir DELETE para usuários autenticados
CREATE POLICY "authenticated_delete_all"
ON public.short_urls
FOR DELETE
TO authenticated
USING (true);

-- Permitir SELECT público apenas para URLs ativas (para redirecionamento)
CREATE POLICY "public_select_active"
ON public.short_urls
FOR SELECT
TO anon
USING (is_active = true AND (expires_at IS NULL OR expires_at > NOW()));

-- 3. Verificar se RLS está habilitado
ALTER TABLE public.short_urls ENABLE ROW LEVEL SECURITY;

-- 4. Verificar políticas criadas
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd
FROM pg_policies 
WHERE tablename = 'short_urls';
