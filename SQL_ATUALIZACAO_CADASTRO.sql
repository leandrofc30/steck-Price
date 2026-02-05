-- SCRIPT COMPLETO DE SEGURANÇA E CADASTRO (Início ao Fim)

-- 1. Criar o Tipo Enum de Roles (se não existir)
DO $$ BEGIN
    CREATE TYPE public.app_role AS ENUM ('super_admin', 'admin', 'gestor', 'membro', 'parceiro');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Criar tabela de Perfis (Profiles)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  role public.app_role DEFAULT 'membro'::public.app_role,
  status TEXT DEFAULT 'Pendente', -- Novo campo para aprovação
  avatar_url TEXT,
  updated_at TIMESTAMP WITH TIME ZONE
);

-- 3. Habilitar Segurança (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 4. Função Trigger para criar perfil AUTOMATICAMENTE ao cadastrar na Auth
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role, status)
  VALUES (
    new.id, 
    new.raw_user_meta_data->>'full_name', 
    'membro', -- Começa como Membro baixo
    'Pendente' -- Começa bloqueado
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Trigger que dispara quando um usuário é criado no Supabase
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 6. POLÍTICAS DE ACESSO (Quem pode ver o quê?)

-- Política: Todos podem ver perfis (necessário para o Login ler o status)
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone" 
ON public.profiles FOR SELECT USING (true);

-- Política: Apenas o próprio usuário ou admins podem editar (para mudar avatar, nome, etc)
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" 
ON public.profiles FOR UPDATE USING (
  auth.uid() = id OR 
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'super_admin'))
);

-- 7. (Opcional) Desbloquear seu usuário atual se você já tiver criado a conta
-- Substitua 'seu@email.com' pelo seu e-mail real para virar Super Admin imediatamente
-- UPDATE public.profiles SET role = 'super_admin', status = 'Ativo' 
-- WHERE id = (SELECT id FROM auth.users WHERE email = 'leandro@steck.com.br');
