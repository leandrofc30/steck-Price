# 🚀 Guia Rápido - Instalação do Encurtador de URL

## Passo 1: Executar Migração no Supabase

1. Acesse o painel do Supabase: https://app.supabase.com
2. Selecione seu projeto
3. Vá em **SQL Editor** no menu lateral
4. Clique em **New Query**
5. Copie e cole o conteúdo do arquivo: `supabase/migrations/create_short_urls_table.sql`
6. Clique em **Run** para executar a migração

## Passo 2: Configurar Variáveis de Ambiente

Certifique-se de que as seguintes variáveis estão configuradas no arquivo `.env.local`:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key
```

## Passo 3: Verificar a Instalação

1. Faça login no sistema como **Super Admin** ou **Admin**
2. No menu lateral, procure por **"Encurtador de URL"** na seção **Gestão**
3. Clique para acessar a página
4. Tente criar uma URL curta de teste

## Passo 4: Testar Redirecionamento

Após criar uma URL curta, teste o redirecionamento:

```
https://seu-dominio.com/api/redirect?code=SEU_CODIGO
```

## ✅ Checklist de Verificação

- [ ] Tabela `short_urls` criada no Supabase
- [ ] Políticas RLS configuradas
- [ ] Função `increment_url_clicks` criada
- [ ] Variáveis de ambiente configuradas
- [ ] Menu "Encurtador de URL" visível no painel
- [ ] Possível criar URLs curtas
- [ ] Redirecionamento funcionando
- [ ] Contador de cliques incrementando

## 🐛 Problemas Comuns

### Menu não aparece
- Verifique se você está logado como Admin ou Super Admin
- Limpe o cache do navegador
- Verifique as permissões em `services/dataService.ts`

### Erro ao criar URL
- Verifique se a migração foi executada corretamente
- Confirme as políticas RLS no Supabase
- Verifique o console do navegador para erros

### Redirecionamento não funciona
- Confirme que a função `increment_url_clicks` foi criada
- Verifique se o endpoint `/api/redirect.ts` está acessível
- Teste diretamente a URL da API

## 📞 Suporte

Se encontrar problemas, verifique:
1. Console do navegador (F12)
2. Logs do Supabase
3. Documentação completa em `ENCURTADOR_URL.md`
