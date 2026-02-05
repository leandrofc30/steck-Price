# Plano de Segurança e Controle de Acessos (RBAC)

Este documento define a arquitetura para implementar o controle de acesso baseado em funções (RBAC - Role Based Access Control) no Sistema Steck Gestão, garantindo que cada usuário acesse apenas o permitido.

## 1. Estrutura de Funções (Roles)

Conforme definido, teremos os seguintes níveis hierárquicos:

| Cargo (Role) | Chave (DB) | Descrição | Permissões Resumidas |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `super_admin` | Acesso total irrestrito. | Tudo (CRUD total, Deletar usuários, Configurações). |
| **Admin** | `admin` | Controle operacional. | Gerenciar produtos, tarefas e usuários (menos Super Admins). |
| **Gestor Steck** | `gestor` | Gestão de tarefas e dados. | Editar tarefas, ver/editar produtos. Sem acesso a configurações globais. |
| **Membro Steck** | `membro` | Operacional básico. | Ver tarefas, comentar, upload de arquivos. Leitura de produtos. |
| **Parceiro Steck** | `parceiro` | Acesso externo restrito. | Apenas visualização do **Drive** (Arquivos). Sem acesso a produtos/tarefas. |

---

## 2. Implementação no Banco de Dados (Supabase)

Como o Supabase gerencia a autenticação em uma tabela protegida (`auth.users`), precisamos criar uma tabela pública "espelho" para guardar o cargo de cada usuário.

### 2.1. Script SQL para Criação (Execute no SQL Editor)

```sql
-- 1. Criar o Tipo Enum para garantir integridade
CREATE TYPE public.app_role AS ENUM (
  'super_admin', 
  'admin', 
  'gestor', 
  'membro', 
  'parceiro'
);

-- 2. Criar tabela de Perfis (Profiles)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  role public.app_role DEFAULT 'membro'::public.app_role,
  avatar_url TEXT,
  updated_at TIMESTAMP WITH TIME ZONE
);

-- 3. Habilitar Segurança (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 4. Função Trigger para criar perfil automaticamente ao cadastrar usuário
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', 'membro');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 6. Políticas de Acesso (Exemplos Práticos)

-- Política: Todos podem ver seus próprios perfis
CREATE POLICY "Public profiles are viewable by everyone" 
ON public.profiles FOR SELECT USING (true);

-- Política: Apenas o próprio usuário ou admins podem editar seu perfil
CREATE POLICY "Users can update own profile" 
ON public.profiles FOR UPDATE USING (
  auth.uid() = id OR 
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('admin', 'super_admin'))
);
```

---

## 3. Protegendo as Funcionalidades (RLS Policies)

A melhor forma de limitar é direto na regra de negócio do banco. O frontend apenas esconde o botão, mas o banco impede a ação.

### Exemplo: Proteção da Tabela de Produtos (`steck_products`)

```sql
ALTER TABLE public.steck_products ENABLE ROW LEVEL SECURITY;

-- 1. Leitura (SELECT): Todos podem ler (exceto Parceiro, se desejar restringir)
CREATE POLICY "Todos podem ver produtos" 
ON public.steck_products FOR SELECT 
USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role != 'parceiro')
);

-- 2. Escrita (INSERT/UPDATE): Apenas Gestores e Admins
CREATE POLICY "Gestores e Admins podem editar produtos" 
ON public.steck_products FOR ALL 
USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('gestor', 'admin', 'super_admin'))
);
```

---

## 4. Estratégia no Frontend (React)

Para o frontend, utilizaremos um **AuthContext** que já baixa o `role` do usuário no login.

### Como limitar funcionalidades:

**1. Rotas Protegidas (Layout):**
No arquivo de rotas, verificamos o role antes de renderizar a página.
```tsx
<ProtectedRoute allowedRoles={['admin', 'super_admin']}>
  <SettingsPage />
</ProtectedRoute>
```

**2. Componentes Condicionais:**
Dentro de uma página, escondemos botões sensíveis.
```tsx
const { user } = useAuth();

return (
  <div>
    <h1>Produtos</h1>
    {(user.role === 'admin' || user.role === 'gestor') && (
      <button onClick={handleEdit}>Editar Produto</button>
    )}
  </div>
);
```

## Próximos Passos
1. Execute o **Script SQL 2.1** no Dashboard do Supabase.
2. Atualize o arquivo `types.ts` para usar as chaves (`admin`, `gestor`) em minúsculo igual ao banco, ou faça um `map` no frontend.
3. Crie o Hook `useAuth` integrado ao Supabase para puxar o perfil.
