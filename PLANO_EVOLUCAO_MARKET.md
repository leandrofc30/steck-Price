# Plano de Evolução: Comparativo de Mercado (Market Intelligence)

Este documento descreve o roteiro estratégico para evoluir o módulo de Comparativo de Mercado do Sistema de Gestão Steck, focando em confiabilidade de dados, inteligência competitiva e automação.

## 🏆 Fase 1: Gestão e Inteligência Visual (Curto Prazo)
*Objetivo: Entregar valor imediato aos gestores com os dados que já possuímos.*

### ✅ 1.0. Scraping Frontend Básico (CONCLUÍDO)
- **Status:** Funcional para Santil e Andra.
- **Limitação:** Depende do navegador do usuário (client-side) e de proxy CORS.

### 🔄 1.1. Exportação de Relatórios (Excel/CSV) (PRIORIDADE IMEDIATA)
- **Funcionalidade:** Implementar a lógica real no botão "Exportar Relatório".
- **Detalhes:** Gerar um arquivo `.xlsx` formatado contendo:
    - SKUs e Nomes Steck.
    - Preços capturados (Santill e Andra).
    - Diferença percentual.
    - Data da captura.
    - Links diretos para os produtos.
- **Valor:** Facilita o compartilhamento de dados com a diretoria ou time comercial e trabalho offline.

### 🔄 1.2. Filtros e Indicadores Visuais (PRIORIDADE IMEDIATA)
- **Funcionalidade:** Adicionar filtros rápidos no topo da tabela.
- **Opções:**
    - "Perdendo Competitividade": Mostrar apenas produtos onde Concorrente < Steck.
    - "Oportunidade de Margem": Mostrar produtos onde Concorrente > Steck.
    - "Alertas Visuais": Ícones coloridos (🔴/🟢) indicando a situação de cada SKU.
- **Valor:** Agilidade na tomada de decisão; foca a atenção no que realmente importa.

### 1.3. Visualização de Histórico de Preços
- **Funcionalidade:** Adicionar um botão/modal em cada produto da tabela para exibir um gráfico de linha.
- **Detalhes:**
    - Eixo X: Tempo (datas de verificação).
    - Eixo Y: Preço (R$).
    - Linhas: Preço Steck vs. Preço Concorrentes.
- **Valor:** Permite identificar se uma queda de preço do concorrente é pontual (promoção) ou tendência de mercado.

---

## ⚙️ Fase 2: Robustez Técnica e Expansão (Médio Prazo)
*Objetivo: Melhorar a precisão da captura de dados e incluir players mais difíceis.*

### 2.1. Backend Scraping (Edge Functions)
- **Problema Atual:** A busca via frontend (navegador do usuário) é frágil, bloqueada facilmente por CORS e dependente da renderização do cliente.
- **Solução:** Migrar a lógica de `comparePrices` para uma Supabase Edge Function ou serviço Node.js (Puppeteer/Playwright).
- **Benefícios:**
    - Acesso a sites que bloqueiam requisições simples.
    - Renderização real de páginas com muito JavaScript (ex: e-commerces modernos).
    - IPs rotativos (se necessário no futuro).

### 2.2. Busca de URLs via Google Search API
- **Problema Atual:** A busca interna dos sites concorrentes falha se o algoritmo deles for ruim ou se o SKU não estiver no título exato.
- **Solução:** Utilizar a Google Custom Search API restrita ao domínio do concorrente (ex: `site:santil.com.br "SKU-123"`).
- **Benefícios:** Precisão muito maior para encontrar a página correta do produto.

### 2.3. Integração Leroy Merlin e Outros
- **Ação:** Com a infraestrutura de Backend Scraping (2.1), adicionar scripts específicos para varrer a Leroy Merlin e outros grandes varejistas.

---

## 🤖 Fase 3: Automação e Alertas (Longo Prazo)
*Objetivo: Transformar o sistema de passivo para ativo.*

### 3.1. Monitoramento Agendado (Cron Jobs)
- **Funcionalidade:** Configurar `pg_cron` no Supabase ou GitHub Actions para rodar a comparação de preços automaticamente (ex: toda madrugada às 04:00).
- **Valor:** Dados sempre atualizados quando o gestor chegar para trabalhar, sem necessidade de sincronização manual.

### 3.2. Sistema de Alertas
- **Funcionalidade:** Enviar notificações (E-mail ou no Painel) baseadas em regras.
- **Exemplos:**
    - "Alerta: O produto X está 20% mais barato na Andra."
    - "Alerta Crítico: 5 produtos da Curva A perderam competitividade hoje."
- **Valor:** Gestão por exceção; garante resposta rápida a movimentos agressivos do mercado.
