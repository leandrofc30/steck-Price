# 🛑 Ação Necessária: Limpeza Forçada

Realizei duas alterações críticas para garantir que o sistema pare de usar a conexão antiga:

1.  **Hardcoding das Credenciais:** Coloquei a URL nova (`https://hryrjxzakfqouwxthntq.supabase.co`) diretamente no código (`services/supabase.ts`), ignorando qualquer configuração de ambiente que possa estar errada ou em cache.
2.  **Auto-Limpeza (Kill Switch):** Adicionei uma lógica no `App.tsx` que detecta se é a primeira vez rodando com a nova configuração. Se for, ele **limpa todo o Local Storage** (logout forçado) e recarrega a página automaticamente.

## O que você deve fazer agora:

1.  **Reinicie o Servidor Local:**
    *   Pare o servidor com `Ctrl + C`.
    *   Rode `npm run dev` novamente.

2.  **Acesse a Aplicação:**
    *   Acesse `http://localhost:3000` (ou a porta que estiver usando).
    *   Você deve ser deslogado automaticamente e ver a tela de login "limpa".
    *   Se tentar logar com o usuário antigo, deve falhar (pois ele não existe no novo banco).

## Se ainda persistir (Muito Improvável):

Se mesmo assim continuar carregando dados antigos, o problema é cache do navegador (Service Worker).
Neste caso:
1. Abra as ferramentas de desenvolvedor (`F12`).
2. Vá na aba **Application** -> **Service Workers**.
3. Marque "Unregister" ou "Bypass for network".
4. Ou simplesmente abra em uma **Janela Anônima**.

Me avise se agora você vê a tela de login e não consegue mais entrar com o usuário antigo.
