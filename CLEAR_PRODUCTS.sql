-- ============================================
-- LIMPEZA TOTAL DE PRODUTOS
-- ============================================

-- Este comando apaga TODOS os produtos cadastrados atualmente.
-- Isso é útil para remover dados de teste/seed e começar limpo
-- com a sincronização real da Loja Steck.

TRUNCATE TABLE public.steck_products;

-- Confirmação (deve retornar 0)
SELECT count(*) FROM public.steck_products;
