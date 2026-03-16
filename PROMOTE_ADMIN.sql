-- ============================================
-- PROMOVER USUÁRIO A SUPER ADMIN
-- Execute este script no SQL Editor do Supabase
-- ============================================

UPDATE public.profiles
SET role = 'super_admin', status = 'Ativo'
WHERE id = (
  SELECT id FROM auth.users WHERE email = 'leandro@mychooice.com'
);

-- Confirmação
SELECT email, role, status 
FROM public.profiles p
JOIN auth.users u ON u.id = p.id
WHERE u.email = 'leandro@mychooice.com';
