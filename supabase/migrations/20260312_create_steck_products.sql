-- CRIAR TABELA steck_products (SE NÃO EXISTIR)
-- Execute este script no SQL Editor do Supabase para corrigir o erro "net::ERR_ABORTED" se a tabela não existir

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

-- Habilitar RLS
ALTER TABLE public.steck_products ENABLE ROW LEVEL SECURITY;

-- Políticas de acesso (Permitir leitura para autenticados)
CREATE POLICY "steck_products_select" ON public.steck_products
    FOR SELECT TO authenticated
    USING (true);

-- Permitir insert/update apenas para admin ou via funções (ajuste conforme necessidade)
-- Por enquanto, liberado para authenticated para não travar o app
CREATE POLICY "steck_products_all" ON public.steck_products
    FOR ALL TO authenticated
    USING (true)
    WITH CHECK (true);
