import { supabase } from './supabase';

// =====================================================
// TIPOS
// =====================================================

export interface DbTask {
  id: string;
  title: string;
  description?: string;
  observation?: string;
  status: 'Pendente' | 'Em Andamento' | 'Em Revisão' | 'Concluída';
  priority: 'Baixa' | 'Média' | 'Alta' | 'Crítica';
  department: string;
  due_date?: string;
  progress: number;
  created_by?: string;
  assigned_to: string[];
  tags: string[];
  created_at: string;
  updated_at: string;
  task_checklist_items?: ChecklistItem[];
  comment_count?: number;
  workspace_id?: string | null;
  department_id?: string | null;
}

export interface ChecklistItem {
  id: string;
  task_id: string;
  text: string;
  done: boolean;
  position: number;
}

export interface TaskActivity {
  id: string;
  task_id: string;
  actor_id?: string;
  action: string;
  old_value?: Record<string, any>;
  new_value?: Record<string, any>;
  created_at: string;
  actor?: {
    full_name: string;
    avatar_url?: string;
  };
}

export interface TaskUser {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
}

// =====================================================
// HELPERS
// =====================================================

function actionLabel(action: string, oldVal?: any, newVal?: any): string {
  switch (action) {
    case 'created': return 'criou a tarefa';
    case 'status_changed':
      return `moveu de "${oldVal?.status}" para "${newVal?.status}"`;
    case 'priority_changed':
      return `alterou a prioridade de "${oldVal?.priority}" para "${newVal?.priority}"`;
    case 'commented': return 'adicionou um comentário';
    case 'assigned': return `atribuiu a tarefa para ${newVal?.name || 'alguém'}`;
    case 'checklist_updated': return 'atualizou a checklist';
    default: return action;
  }
}

export { actionLabel };

// =====================================================
// TAREFAS - CRUD
// =====================================================

/** Busca todas as tarefas com contagem de itens de checklist. Filtra por workspace quando informado. */
export async function getTasks(filters?: {
  status?: string;
  priority?: string;
  department?: string;
  workspace_id?: string | null;
}): Promise<DbTask[]> {
  let query = supabase
    .from('tasks')
    .select(`
      *,
      task_checklist_items(id, text, done, position)
    `)
    .order('created_at', { ascending: false });

  if (filters?.status) query = query.eq('status', filters.status);
  if (filters?.priority) query = query.eq('priority', filters.priority);
  if (filters?.department) query = query.eq('department', filters.department);
  if (filters?.workspace_id != null) {
    query = query.or(`workspace_id.eq.${filters.workspace_id},workspace_id.is.null`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as DbTask[];
}

/** Busca uma tarefa pelo ID */
export async function getTaskById(id: string): Promise<DbTask | null> {
  const { data, error } = await supabase
    .from('tasks')
    .select(`*, task_checklist_items(id, text, done, position)`)
    .eq('id', id)
    .single();
  if (error) return null;
  return data as DbTask;
}

/** Cria uma nova tarefa. workspace_id/department_id omitidos por padrão para evitar 500 (RLS/colunas). */
export async function createTask(task: Partial<DbTask>): Promise<DbTask> {
  const { data: { user } } = await supabase.auth.getUser();
  const payload: Record<string, unknown> = {
    title: task.title,
    description: task.description,
    observation: task.observation,
    status: task.status ?? 'Pendente',
    priority: task.priority ?? 'Média',
    department: task.department ?? 'Geral',
    due_date: task.due_date,
    progress: task.progress ?? 0,
    assigned_to: task.assigned_to ?? [],
    tags: task.tags ?? [],
    created_by: user?.id,
  };
  // Só envia se a coluna existir e não quebrar RLS; senão omitir evita 500
  if (task.workspace_id != null && task.workspace_id !== '') payload.workspace_id = task.workspace_id;
  if (task.department_id != null && task.department_id !== '') payload.department_id = task.department_id;

  const { data, error } = await supabase
    .from('tasks')
    .insert(payload)
    .select()
    .single();
  if (error) {
    console.error('[createTask] Supabase error:', error.code, error.message, error.details);
    throw error;
  }
  return data as DbTask;
}

/** Atualiza uma tarefa existente */
export async function updateTask(id: string, updates: Partial<DbTask>): Promise<DbTask> {
  const { data, error } = await supabase
    .from('tasks')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data as DbTask;
}

/** Deleta uma tarefa */
export async function deleteTask(id: string): Promise<void> {
  const { error } = await supabase.from('tasks').delete().eq('id', id);
  if (error) throw error;
}

// =====================================================
// CHECKLIST
// =====================================================

/** Salva a checklist completa de uma tarefa (upsert) */
export async function saveChecklist(
  taskId: string,
  items: { id?: string; text: string; done: boolean; position: number }[]
): Promise<void> {
  // Deleta todos os items existentes
  await supabase.from('task_checklist_items').delete().eq('task_id', taskId);

  if (items.length === 0) return;

  const { error } = await supabase.from('task_checklist_items').insert(
    items.map((item, i) => ({
      task_id: taskId,
      text: item.text,
      done: item.done,
      position: item.position ?? i,
    }))
  );
  if (error) throw error;

  // Atualiza progresso
  const completed = items.filter(i => i.done).length;
  const total = items.length;
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
  await updateTask(taskId, { progress });
}

// =====================================================
// HISTÓRICO DE ATIVIDADES
// =====================================================

/** Busca o histórico de atividades de uma tarefa */
export async function getTaskActivity(taskId: string): Promise<TaskActivity[]> {
  const { data, error } = await supabase
    .from('task_activity_log')
    .select('*, actor:task_users_list(full_name, avatar_url)')
    .eq('task_id', taskId)
    .order('created_at', { ascending: false });
  if (error) return [];
  return (data ?? []) as TaskActivity[];
}

/** Registra manualmente uma atividade */
export async function logActivity(
  taskId: string,
  action: string,
  oldValue?: Record<string, any>,
  newValue?: Record<string, any>
): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  await supabase.from('task_activity_log').insert({
    task_id: taskId,
    actor_id: user?.id,
    action,
    old_value: oldValue,
    new_value: newValue,
  });
}

// =====================================================
// NOTIFICAÇÕES
// =====================================================

/** Conta notificações não lidas do usuário logado */
export async function getUnreadNotificationCount(): Promise<number> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 0;
  const { count } = await supabase
    .from('task_notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('is_read', false);
  return count ?? 0;
}

/** Busca as notificações do usuário logado */
export async function getNotifications(limit = 20) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data } = await supabase
    .from('task_notifications')
    .select('*, task:tasks(title)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(limit);
  return data ?? [];
}

/** Marca todas as notificações como lidas */
export async function markAllNotificationsRead(): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase
    .from('task_notifications')
    .update({ is_read: true })
    .eq('user_id', user.id)
    .eq('is_read', false);
}

// =====================================================
// USUÁRIOS (para @menções e assignees)
// =====================================================

/** Busca usuários para @menção (autocomplete) */
export async function searchUsers(query: string): Promise<TaskUser[]> {
  const { data } = await supabase
    .from('task_users_list')
    .select('id, email, full_name, avatar_url')
    .or(`full_name.ilike.%${query}%,email.ilike.%${query}%`)
    .limit(8);
  return (data ?? []) as TaskUser[];
}

/** Busca todos os usuários do sistema */
export async function getAllUsers(): Promise<TaskUser[]> {
  const { data } = await supabase
    .from('task_users_list')
    .select('id, email, full_name, avatar_url')
    .limit(50);
  return (data ?? []) as TaskUser[];
}
