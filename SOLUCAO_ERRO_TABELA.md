# 🔧 SOLUÇÃO DO ERRO: Tabela não encontrada

## O Problema
O erro ocorre porque a tabela `short_urls` ainda não foi criada no banco de dados Supabase.

## ✅ Solução Passo a Passo

### Passo 1: Acessar o Supabase
1. Abra seu navegador
2. Acesse: https://app.supabase.com
3. Faça login na sua conta
4. Selecione o projeto **steck-gestão**

### Passo 2: Abrir o SQL Editor
1. No menu lateral esquerdo, clique em **SQL Editor** (ícone de banco de dados)
2. Clique no botão **+ New Query** (canto superior direito)

### Passo 3: Copiar e Colar o Script SQL
1. Abra o arquivo: `supabase/migrations/create_short_urls_table.sql`
2. Copie TODO o conteúdo do arquivo (Ctrl+A, Ctrl+C)
3. Cole no SQL Editor do Supabase (Ctrl+V)

### Passo 4: Executar o Script
1. Clique no botão **RUN** (canto inferior direito) ou pressione Ctrl+Enter
2. Aguarde alguns segundos
3. Você verá a mensagem "Success. No rows returned" - isso é NORMAL e significa que funcionou!

### Passo 5: Verificar se Funcionou
Execute esta query no SQL Editor para confirmar:

```sql
SELECT tablename FROM pg_tables WHERE tablename = 'short_urls';
```

Se retornar uma linha com `short_urls`, está tudo certo! ✅

### Passo 6: Testar no Sistema
1. Volte para o sistema (localhost:3000)
2. Acesse **Encurtador de URL** no menu
3. Tente criar uma URL novamente
4. Agora deve funcionar! 🎉

## 🐛 Se Ainda Não Funcionar

### Verifique o Console do Navegador
1. Pressione F12 no navegador
2. Vá na aba **Console**
3. Tente criar uma URL novamente
4. Copie a mensagem de erro completa e me envie

### Verifique as Variáveis de Ambiente
Confirme que o arquivo `.env.local` tem:

```env
VITE_SUPABASE_URL=https://hryrjxzakfqouwxthntq.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_xN0JZG6U0gK8l1JVbAqgCQ_dz6rFVKM
```

### Limpe o Cache
1. Pressione Ctrl+Shift+R para recarregar a página sem cache
2. Ou feche e abra o navegador novamente

## 📞 Mensagens de Erro Comuns

| Erro | Solução |
|------|---------|
| "Tabela não encontrada" | Execute a migração SQL |
| "Este código já está em uso" | Use outro código personalizado ou deixe em branco |
| "Erro ao verificar código" | Verifique as políticas RLS no Supabase |
| "Permission denied" | Execute a migração SQL novamente |

## ✨ Após Resolver

Você poderá:
- ✅ Criar URLs curtas
- ✅ Gerenciar todas as URLs
- ✅ Ver estatísticas de cliques
- ✅ Ativar/desativar URLs
- ✅ Copiar URLs com um clique
