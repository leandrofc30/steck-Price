# 🚀 DEPLOY NA VERCEL - Guia Completo

## ✅ Preparação Concluída

Acabei de:
- ✅ Inicializar Git no projeto
- ✅ Fazer commit de todos os arquivos
- ✅ Verificar que o build funciona localmente

## 📋 Opções de Deploy

### Opção 1: Deploy via Dashboard da Vercel (RECOMENDADO)

#### Passo 1: Conectar ao GitHub/GitLab
1. Acesse: https://vercel.com/dashboard
2. Clique em **"Add New..."** → **"Project"**
3. Escolha **"Import Git Repository"**
4. Se ainda não conectou, conecte sua conta GitHub/GitLab
5. Faça push do código para um repositório:

```bash
# Criar repositório no GitHub primeiro, depois:
git remote add origin https://github.com/SEU_USUARIO/steck-gestao.git
git branch -M main
git push -u origin main
```

6. Na Vercel, selecione o repositório `steck-gestao`
7. Configure as variáveis de ambiente (veja abaixo)
8. Clique em **"Deploy"**

---

### Opção 2: Deploy via CLI (Mais Rápido)

#### Passo 1: Instalar Vercel CLI
```bash
npm install -g vercel
```

#### Passo 2: Fazer Login
```bash
vercel login
```

#### Passo 3: Deploy
```bash
vercel --prod
```

---

## 🔐 Variáveis de Ambiente na Vercel

**IMPORTANTE**: Configure estas variáveis no painel da Vercel:

1. Acesse: https://vercel.com/SEU_PROJETO/settings/environment-variables
2. Adicione cada variável:

### Variáveis Obrigatórias:

```env
VITE_SUPABASE_URL=https://hryrjxzakfqouwxthntq.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_xN0JZG6U0gK8l1JVbAqgCQ_dz6rFVKM

SUPABASE_URL=https://hryrjxzakfqouwxthntq.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sb_publishable_xN0JZG6U0gK8l1JVbAqgCQ_dz6rFVKM

VITE_B2_ENDPOINT=s3.us-east-005.backblazeb2.com
VITE_B2_KEY_ID=005643456443e530000000001
VITE_B2_APPLICATION_KEY=K005YRQ0xYoKFh0IinDvQZtUa5Bbxhg
VITE_B2_BUCKET_NAME=gestao-steck
```

**Marque todas como disponíveis para**: Production, Preview e Development

---

## 🔧 Configurações do Projeto na Vercel

### Build Settings:
- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Install Command**: `npm install`

### Root Directory:
- Deixe em branco (raiz do projeto)

---

## ✅ Verificar Após Deploy

1. **Acesse a URL do deploy** (ex: https://steck-gestao.vercel.app)
2. **Teste o login**
3. **Acesse o Encurtador de URL**
4. **Crie uma URL de teste**
5. **Teste o redirecionamento**: `https://seu-dominio.vercel.app/s/codigo`

---

## 🐛 Problemas Comuns

### Build Falha
- Verifique se todas as variáveis de ambiente estão configuradas
- Veja os logs de build na Vercel
- Certifique-se que `npm run build` funciona localmente

### Erro 404 nas Rotas
- Verifique se o `vercel.json` está configurado corretamente
- O arquivo já está configurado com as rotas necessárias

### Encurtador não Funciona
- Confirme que a tabela `short_urls` foi criada no Supabase
- Verifique se as variáveis `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` estão corretas
- Teste o endpoint: `https://seu-dominio.vercel.app/api/redirect?code=teste123`

---

## 📞 Próximos Passos

1. **Escolha uma opção de deploy** (Dashboard ou CLI)
2. **Configure as variáveis de ambiente**
3. **Faça o deploy**
4. **Teste a aplicação**
5. **Me avise se der algum erro!**

---

## 🎯 Deploy Rápido (Se já tem tudo configurado)

```bash
# Se já tem o repositório no GitHub:
git push origin main

# Ou via CLI:
vercel --prod
```

A Vercel vai detectar automaticamente e fazer o deploy! 🚀
