-- ============================================
-- FORÇAR PROMOÇÃO DE USUÁRIO (V2 - INFALÍVEL)
-- ============================================

-- 1. Garante que o usuário existe na tabela profiles
INSERT INTO public.profiles (id, full_name, role, status)
SELECT id, raw_user_meta_data->>'full_name', 'super_admin', 'Ativo'
FROM auth.users 
WHERE email = 'leandro@mychooice.com'
ON CONFLICT (id) DO UPDATE 
SET role = 'super_admin', status = 'Ativo';

-- 2. Atualiza qualquer registro existente (redundância)
UPDATE public.profiles
SET role = 'super_admin', status = 'Ativo'
WHERE id = (SELECT id FROM auth.users WHERE email = 'leandro@mychooice.com');

-- 3. Verifica o resultado
SELECT u.email, p.role, p.status 
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE u.email = 'leandro@mychooice.com';
