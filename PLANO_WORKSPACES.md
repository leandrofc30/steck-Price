# Plano de implementação: Workspaces (multi-tenant)

Objetivo: suportar múltiplos clientes (ex.: **Steck**, **Schneider**), cada um com departamentos e acessos restritos por empresa e por departamento.

---

## 1. Modelo de dados

- [ ] **1.1** Criar tabela `workspaces` (empresas/clientes)
  - `id` (uuid, PK)
  - `name` (texto, ex: "Steck", "Schneider")
  - `slug` (texto único, ex: "steck", "schneider")
  - `settings` (jsonb opcional: logo, tema, etc.)
  - `created_at`, `updated_at`

- [ ] **1.2** Criar tabela `departments` (departamentos por workspace)
  - `id` (uuid, PK)
  - `workspace_id` (FK → workspaces)
  - `name` (ex: "Manutenção", "TI", "RH")
  - `slug` (único dentro do workspace)
  - `created_at`, `updated_at`

- [ ] **1.3** Criar tabela `workspace_members` (quem acessa qual empresa e com qual papel)
  - `id` (uuid, PK)
  - `workspace_id` (FK → workspaces)
  - `user_id` (FK → auth.users)
  - `role` (enum: `admin`, `member`, `viewer` ou conforme regra de negócio)
  - `department_ids` (array de uuid, opcional — restringe a certos departamentos)
  - `created_at`, `updated_at`

- [ ] **1.4** Vincular tabelas existentes ao workspace
  - **tasks**: adicionar `workspace_id` (FK) e opcionalmente `department_id` (FK)
  - **task_attachments**: herdam do task (workspace indireto)
  - **drive_folders** / **drive_files**: adicionar `workspace_id` para isolamento por cliente
  - **profiles** ou usuários: definir workspace “padrão” ou listar acessos via `workspace_members`

- [ ] **1.5** Migrations no Supabase
  - Script SQL para criar tabelas e FKs
  - Migração de dados: atribuir um `workspace_id` padrão (ex.: Steck) a registros existentes

---

## 2. Autenticação e contexto

- [ ] **2.1** Definir “workspace atual” do usuário
  - Se só tem um workspace: usar esse
  - Se tem vários: seletor no header ou subdomínio/rota (ex. `/steck/`, `/schneider/`)

- [ ] **2.2** Ao fazer login (ou ao trocar de workspace)
  - Carregar lista de workspaces do usuário (`workspace_members`)
  - Persistir workspace ativo (localStorage ou contexto React)

- [ ] **2.3** Incluir `workspace_id` (e quando aplicável `department_id`) em todas as chamadas/APIs que listam ou criam tarefas, anexos e arquivos do Drive

---

## 3. RLS (Row Level Security) no Supabase

- [ ] **3.1** Políticas em `tasks`
  - SELECT: usuário só vê tarefas do(s) workspace(s) em que é membro (e, se houver, do(s) departamento(s) permitidos)
  - INSERT/UPDATE/DELETE: mesmo critério + role (ex.: apenas `admin` ou `member` pode criar/editar)

- [ ] **3.2** Políticas em `task_attachments`
  - SELECT/INSERT/DELETE: permitido apenas se o usuário tiver acesso à tarefa (via workspace/department)

- [ ] **3.3** Políticas em `drive_folders` e `drive_files`
  - Restringir por `workspace_id`: usuário só vê/edita arquivos do workspace atual (e departamento, se aplicável)

- [ ] **3.4** Políticas em `workspace_members`
  - Usuário só vê/edita membros do workspace em que ele é `admin` (ou equivalente)

- [ ] **3.5** Testar com dois usuários em workspaces diferentes (Steck x Schneider) e garantir que um não vê dados do outro

---

## 4. Backend (Node/Express)

- [ ] **4.1** Endpoints que leem/escrevem tarefas ou arquivos
  - Receber ou inferir `workspace_id` (header, query ou token/sessão)
  - Filtrar sempre por `workspace_id` (e `department_id` quando necessário)

- [ ] **4.2** Upload (B2) e estrutura de pastas
  - Manter pasta master **Tarefas** e subpastas por tarefa
  - Opcional: prefixar no B2 por workspace, ex. `{workspace_slug}/Tarefas/task-xxx/` para isolamento total no storage

- [ ] **4.3** Signed URLs e delete
  - Garantir que a key do arquivo pertence ao workspace do usuário antes de gerar URL ou deletar

---

## 5. Frontend

- [ ] **5.1** Contexto de Workspace
  - Provider com `currentWorkspace`, `departments`, `setCurrentWorkspace`
  - Carregar workspaces do usuário após login

- [ ] **5.2** Seletor de workspace (se múltiplos)
  - No header ou menu: dropdown “Steck / Schneider” (e possivelmente filtro por departamento)

- [ ] **5.3** Telas que criam/editam recursos
  - **Criar/editar tarefa**: escolher departamento (lista do workspace atual) e salvar `workspace_id` + `department_id`
  - **Drive**: listar apenas pastas/arquivos do workspace atual; uploads com `workspace_id`

- [ ] **5.4** Filtros e listagens
  - Tarefas: filtrar por workspace (e departamento)
  - Relatórios e boards: respeitar workspace e permissões por departamento

- [ ] **5.5** Acessos restritos por departamento
  - Se `workspace_members.department_ids` estiver preenchido, restringir listagens e ações aos departamentos permitidos (no front e no backend/RLS)

---

## 6. Cadastro e administração

- [ ] **6.1** Tela (ou área admin) para CRUD de **Workspaces**
  - Criar Steck, Schneider, etc.

- [ ] **6.2** Por workspace: CRUD de **Departamentos**
  - Manutenção, TI, RH, etc., por cliente

- [ ] **6.3** Gestão de **membros**
  - Convidar/vincular usuário ao workspace com role
  - Opcional: restringir a certos departamentos (`department_ids`)

- [ ] **6.4** Seed inicial
  - Workspaces: Steck, Schneider
  - Departamentos padrão por workspace
  - Atribuir usuários existentes ao workspace correto

---

## 7. Testes e go-live

- [ ] **7.1** Testar: usuário da Steck não vê tarefas/arquivos da Schneider
- [ ] **7.2** Testar: usuário com acesso só ao departamento “TI” não vê tarefas de “Manutenção” do mesmo workspace
- [ ] **7.3** Testar: upload de anexos de tarefa continua indo para B2 em **Tarefas/task-xxx/** (e, se implementado, prefixo por workspace)
- [ ] **7.4** Documentar variáveis de ambiente e configuração de RLS para deploy
- [ ] **7.5** Plano de migração: dados atuais associados a um workspace padrão (ex.: Steck) e comunicação com usuários sobre troca de workspace se necessário

---

## Ordem sugerida de implementação

1. Modelo de dados (1.1–1.5) e migrations  
2. Seed: workspaces Steck/Schneider e departamentos  
3. RLS (3.1–3.5)  
4. Backend: filtros por workspace/department (4.1–4.3)  
5. Frontend: contexto + seletor de workspace (5.1–5.2)  
6. Ajustes em tarefas e Drive (5.3–5.5) e restrição por departamento  
7. Telas de administração (6.1–6.4)  
8. Testes e go-live (7.1–7.5)  

---

*Documento criado para orientar a implementação de workspaces e acessos restritos por empresa e departamento.*
