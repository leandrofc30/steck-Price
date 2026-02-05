UPDATE public.profiles 
SET status = 'Ativo', role = 'super_admin' 
WHERE id = (SELECT id FROM auth.users WHERE email = 'mychooice@mychooice.com');
