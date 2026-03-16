-- ============================================
-- SCRIPT DE CORREÇÃO: steck_products (Permissões e Tabela)
-- Execute este script no SQL Editor do Supabase
-- ============================================

-- 1. Garantir que a tabela existe (Re-criar se necessário)
CREATE TABLE IF NOT EXISTS public.steck_products (
    sku TEXT PRIMARY KEY,
    name TEXT,
    price NUMERIC,
    price_andra NUMERIC,
    price_santil NUMERIC,
    category TEXT,
    image_url TEXT,
    url TEXT,
    status TEXT DEFAULT 'Ativo',
    seller_name TEXT DEFAULT 'Steck',
    last_price_check TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Habilitar RLS (Segurança)
ALTER TABLE public.steck_products ENABLE ROW LEVEL SECURITY;

-- 3. Limpar políticas antigas para evitar conflitos
DROP POLICY IF EXISTS "steck_products_select" ON public.steck_products;
DROP POLICY IF EXISTS "steck_products_all" ON public.steck_products;
DROP POLICY IF EXISTS "Authenticated users can do everything on steck_products" ON public.steck_products;
DROP POLICY IF EXISTS "Public read steck_products" ON public.steck_products;

-- 4. Criar políticas PERMISSIVAS para leitura (Qualquer um autenticado ou anônimo pode ler)
-- Isso resolve o problema de acesso à tabela
CREATE POLICY "Public read steck_products"
  ON public.steck_products
  FOR SELECT
  TO public
  USING (true);

-- 5. Criar políticas para escrita (Apenas autenticados)
CREATE POLICY "Authenticated insert/update steck_products"
  ON public.steck_products
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 6. Recarregar os dados de exemplo (com imagens corrigidas)
INSERT INTO public.steck_products (sku, name, price, price_andra, price_santil, category, status, seller_name, image_url)
VALUES
  ('S30005', 'Quadro Tomada Industrial Idr 3Xqua5046 3Xqua3046 Dj Ip67 Steck S1305034', 4119.23, NULL, 4105.40, 'Industrial', 'Ativo', 'Steck', 'https://placehold.co/50'),
  ('S30100', 'QuadroTomadaNbr Idr125A 6Xs8641 Dj Ip44 Steck S1812119', 1914.73, NULL, 1951.47, 'Industrial', 'Ativo', 'Steck', 'https://placehold.co/50'),
  ('S30110', 'Quadro Andar 3X40A 2Xn5046 4Xs8641 + Pg29 Ip40 Steck S23101003', 1254.68, NULL, 1257.68, 'Industrial', 'Ativo', 'Steck', 'https://placehold.co/50'),
  ('S30090', 'Quadro Tomada Industrial Idr 3Xqua5246 3Xqua3246 Dj Ip67 Steck S1306037', 4256.55, NULL, 4126.58, 'Industrial', 'Ativo', 'Steck', 'https://placehold.co/50'),
  ('S30130', 'Quadro Andar 3X40A Idr40A 2Xn5046 4Xs8641 Pg29 Ip40 Steck S32201003Dr', 1776.68, NULL, 1723.83, 'Industrial', 'Ativo', 'Steck', 'https://placehold.co/50'),
  ('S30142', 'Quadro Andar 1X63A Idr63A 2Xn3244 4Xs8641Am Pg29 Ip40 Steck S32201007Dr', 1835.01, NULL, NULL, 'Industrial', 'Ativo', 'Steck', 'https://placehold.co/50')
ON CONFLICT (sku) DO UPDATE 
SET price = EXCLUDED.price, 
    price_santil = EXCLUDED.price_santil,
    image_url = EXCLUDED.image_url,
    updated_at = NOW();

-- 7. Grant explícito de permissões (caso o role 'anon' ou 'authenticated' não tenha)
GRANT SELECT ON public.steck_products TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.steck_products TO authenticated;
GRANT ALL ON public.steck_products TO service_role;
