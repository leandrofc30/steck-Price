-- ============================================
-- SEED DE PRODUTOS E CONFIGURAÇÕES
-- Execute este script no SQL Editor do Supabase
-- ============================================

-- 1. Inserir Configurações de Scraping
INSERT INTO public.scraping_configs (site_name, base_url, search_url_pattern, selector_config, is_active)
VALUES
  ('andra', 'https://www.andra.com.br', 'https://www.andra.com.br/buscar?q={{sku}}', '{"price_selector": ".price", "name_selector": ".product-name"}', true),
  ('santil', 'https://www.santil.com.br', 'https://www.santil.com.br/catalogsearch/result/?q={{sku}}', '{"price_selector": ".price-box .price", "name_selector": ".product-item-name"}', true),
  ('steck_internal', 'https://loja.steck.com.br', '', '{}', true)
ON CONFLICT (site_name) DO NOTHING;

-- 2. Inserir Produtos de Exemplo (Seed Data)
-- Estes dados aparecerão imediatamente na tela de Comparativo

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
    updated_at = NOW();

-- 3. Inserir Mapeamentos Iniciais
INSERT INTO public.product_site_mappings (sku, site_name, external_identifier)
VALUES
  ('S30005', 'santil', 'S30005'),
  ('S30100', 'santil', 'S30100'),
  ('S30110', 'santil', 'S30110'),
  ('S30090', 'santil', 'S30090'),
  ('S30130', 'santil', 'S30130')
ON CONFLICT (sku, site_name) DO NOTHING;
