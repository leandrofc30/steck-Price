-- Tabela para configurações globais do sistema
CREATE TABLE public.system_settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  description TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Habilitar RLS
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- Política de Leitura: Todos (inclusive público/anonimo) podem ler as configurações da tela de login
CREATE POLICY "Public can read login settings" 
ON public.system_settings FOR SELECT 
USING (true);

-- Política de Escrita: Apenas Super Admins podem alterar
CREATE POLICY "Only Super Admins can update settings" 
ON public.system_settings FOR UPDATE 
USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'super_admin')
);

-- Inserir dados iniciais (Padrão)
INSERT INTO public.system_settings (key, value, description) VALUES
('login_title', 'Transformando energia em soluções inteligentes.', 'Título principal da tela de login'),
('login_subtitle', 'Acesse o portal de gestão para controlar tarefas e atendimentos com a eficiência e segurança que sua equipe precisa.', 'Subtítulo da tela de login'),
('login_bg_url', 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?q=80&w=2070&auto=format&fit=crop', 'URL da imagem de fundo da tela de login')
ON CONFLICT (key) DO NOTHING;
