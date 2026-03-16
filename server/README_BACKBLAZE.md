# Backblaze B2 — Upload de arquivos

O sistema **está conectado** ao Backblaze B2. Os uploads (anexos de tarefas, Drive) usam o B2.

## O que precisa estar ok

1. **Variáveis no `server/.env`**
   - `B2_KEY_ID`
   - `B2_APPLICATION_KEY`
   - `B2_BUCKET`
   - `B2_ENDPOINT` (ex.: `https://s3.us-east-005.backblazeb2.com`)
   - `B2_REGION` (ex.: `us-east-005`)

2. **Servidor da API rodando na porta 4000**
   - O frontend (Vite) faz proxy de `/api/upload-url`, `/api/files`, `/api/signed-url`, `/api/delete-file` para `http://localhost:4000`.
   - Se o servidor não estiver rodando, o upload falha (erro de rede ou 502).

**Como subir o servidor:**

```bash
cd server
npm install
npm run dev
```

Ou da raiz do projeto:

```bash
cd server && npm run dev
```

O servidor carrega o `.env` de `server/.env` automaticamente.

## Fluxo do upload

1. Frontend chama `POST /api/upload-url` com nome/tipo/tamanho do arquivo.
2. Servidor gera uma **signed URL** do B2 (S3 API) e devolve ao frontend.
3. Frontend envia o arquivo com **PUT** direto para a URL do B2.
4. Servidor registra o arquivo no Supabase (`task_attachments` ou `drive_files`).

Se o upload “não funcionar”, verifique no navegador (F12 → Network) se a chamada a `/api/upload-url` retorna 200 ou se dá erro (conexão recusada = servidor parado; 500 = conferir variáveis B2 no `.env`).

---

## CORS no bucket B2 (obrigatório para upload pelo navegador)

O passo 3 envia o arquivo **do navegador direto para o B2**. O bucket precisa permitir a **origem** do seu app (CORS), senão o navegador bloqueia com erro tipo:

`Access to fetch at 'https://s3.us-east-005.backblazeb2.com/...' from origin 'http://localhost:3001' has been blocked by CORS policy`

**Solução:** configurar CORS no bucket no Backblaze.

### Opção A — Console B2 (se disponível)

1. Acesse o [Backblaze B2 Console](https://secure.backblaze.com/b2_buckets.htm).
2. Abra o bucket (ex.: `gestao-steck`).
3. Em **CORS Rules** / **Bucket Settings**, adicione uma regra:
   - **Origins:** `http://localhost:3000`, `http://localhost:3001`, `http://localhost:3002`, `http://127.0.0.1:3001` e em produção a URL do app (ex.: `https://seu-app.vercel.app`).
   - **Métodos:** `PUT`, `GET`, `HEAD`.
   - **Headers:** `Content-Type` ou `*`.
   - **API:** S3-compatible API.

### Opção B — AWS CLI (S3 API)

1. Instale o [AWS CLI](https://aws.amazon.com/cli/) e configure um profile para o B2 (endpoint + credenciais em `~/.aws/config` e `~/.aws/credentials`).
2. Use o arquivo `server/b2-cors.xml` (exemplo no projeto).
3. Aplique (troque bucket e profile se necessário):

```bash
aws s3api put-bucket-cors --bucket gestao-steck --cors-configuration file://server/b2-cors.xml --endpoint-url https://s3.us-east-005.backblazeb2.com --profile b2
```

Depois de salvar o CORS, teste o upload de novo (F5 na página).
