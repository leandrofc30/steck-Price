# ⚠️ DEPLOY FALHOU - Falta Configurar Variáveis de Ambiente

## 🔴 Problema Identificado

O deploy falhou porque as **variáveis de ambiente** não estão configuradas na Vercel.

## ✅ SOLUÇÃO RÁPIDA (5 minutos)

### Passo 1: Acessar Configurações do Projeto

1. Acesse: https://vercel.com/mychooices-projects/steck-gestao/settings/environment-variables
2. Ou vá em: **Dashboard** → **steck-gestao** → **Settings** → **Environment Variables**

### Passo 2: Adicionar Cada Variável

Clique em **"Add New"** e adicione uma por uma:

#### Variáveis Obrigatórias:

| Name | Value |
|------|-------|
| `VITE_SUPABASE_URL` | `https://hryrjxzakfqouwxthntq.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `sb_publishable_xN0JZG6U0gK8l1JVbAqgCQ_dz6rFVKM` |
| `SUPABASE_URL` | `https://hryrjxzakfqouwxthntq.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | `sb_publishable_xN0JZG6U0gK8l1JVbAqgCQ_dz6rFVKM` |
| `VITE_B2_ENDPOINT` | `s3.us-east-005.backblazeb2.com` |
| `VITE_B2_KEY_ID` | `005643456443e530000000001` |
| `VITE_B2_APPLICATION_KEY` | `K005YRQ0xYoKFh0IinDvQZtUa5Bbxhg` |
| `VITE_B2_BUCKET_NAME` | `gestao-steck` |

**IMPORTANTE**: Para cada variável, marque:
- ✅ Production
- ✅ Preview  
- ✅ Development

### Passo 3: Fazer Redeploy

Depois de adicionar todas as variáveis:

1. Vá em: **Deployments** (no menu do projeto)
2. Clique nos **3 pontinhos** do último deployment
3. Clique em **"Redeploy"**
4. Aguarde o build completar

---

## 🎯 Alternativa: Usar o Script de Configuração

Posso criar um script para configurar tudo automaticamente via CLI. Quer que eu faça isso?

---

## 📊 Links Úteis

- **Projeto na Vercel**: https://vercel.com/mychooices-projects/steck-gestao
- **Configurações**: https://vercel.com/mychooices-projects/steck-gestao/settings
- **Deployments**: https://vercel.com/mychooices-projects/steck-gestao/deployments
- **Último Deploy**: https://vercel.com/mychooices-projects/steck-gestao/4reYfPRs5ExAd9AmrhGwMKAfXFJF

---

## ✅ Depois de Configurar

O deploy vai funcionar automaticamente! Você verá:
- ✅ Build bem-sucedido
- ✅ Site publicado em: https://steck-gestao.vercel.app (ou seu domínio customizado)
- ✅ Encurtador de URL funcionando em produção

---

**Configure as variáveis agora e me avise quando terminar para eu fazer o redeploy!** 🚀
