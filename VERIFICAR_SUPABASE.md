# 🔄 Como Verificar a Mudança do Supabase

Você alterou as configurações, mas o sistema ainda pode estar conectado ao antigo por dois motivos principais:

1. **Servidor Local não foi reiniciado:** O arquivo `.env` só é lido quando o servidor inicia.
2. **Cache do Navegador:** A sessão antiga ainda está salva no navegador.

## 🛠️ Passo a Passo para Resolver

### 1. Reinicie o Servidor Local (Obrigatório)

No terminal onde está rodando `npm run dev`:
1. Pressione `Ctrl + C` para parar o servidor.
2. Execute novamente: `npm run dev`.

Isso forçará o carregamento das novas variáveis:
- URL: `https://hryrjxzakfqouwxthntq.supabase.co`
- Key: `sb_publishable_...`

### 2. Verifique o Console do Navegador

Adicionei um log para mostrar qual URL está sendo usada.
1. Abra o navegador (Chrome/Edge/Firefox).
2. Pressione `F12` para abrir as Ferramentas de Desenvolvedor.
3. Vá na aba **Console**.
4. Procure por: `Supabase Init: { url: "..." }`.
   - Se mostrar a URL nova (`hryrj...`), está correto!
   - Se mostrar a antiga, o servidor não reiniciou ou há cache agressivo.

### 3. Limpe os Dados do Site (Se necessário)

Se a URL estiver correta mas você ainda ver dados antigos ou estiver logado como usuário antigo:
1. Com o console aberto (`F12`), vá na aba **Application** (ou Armazenamento).
2. No menu lateral, clique em **Storage** (ou Armazenamento Local).
3. Clique em **Clear Site Data** (Limpar dados do site).
4. Recarregue a página.

Isso forçará o logout e limpará qualquer referência à base antiga.

---

## ⚠️ Atenção: Banco de Dados Novo = Dados Novos

Ao conectar no novo Supabase, o sistema estará "zerado" (sem usuários, sem produtos, sem tarefas), a menos que você tenha migrado os dados ou rodado os scripts de criação de tabelas (`migrations`).

Se você ver erros de "Tabela não encontrada" ou "Erro ao buscar dados", é porque o novo banco precisa ser configurado com as tabelas.

Use os arquivos na pasta `supabase/migrations` para criar a estrutura no novo banco.
