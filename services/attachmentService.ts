import { supabase } from './supabase';

// URL base da API de upload (em dev o Vite faz proxy de /api/* para localhost:4000). Exportada para uso no Drive.
export const getApiBase = () => (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_API_URL) || '';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface TaskAttachment {
  id: string;
  task_id: string;
  file_name: string;
  storage_path: string;
  url?: string;
  size?: string;
  file_type: string;
  mime_type?: string;
  created_by?: string;
  created_at: string;
  approval_status?: ApprovalStatus;
  version_number?: number;
  parent_id?: string | null;
  is_latest?: boolean;
}

// Pasta master no Drive e no B2 para anexos de tarefas
const TASKS_FOLDER = 'Tarefas';

/**
 * Gera o path no B2 para o anexo de uma tarefa:
 * Tarefas/task-{taskId-curto}/{timestamp}-{nomeArquivo}
 */
function buildTaskAttachmentPath(taskId: string, taskTitle: string, fileName: string): string {
  const slug = (taskTitle || taskId)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40);
  const shortId = taskId.replace(/-/g, '').slice(0, 8);
  const cleanName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const ts = Date.now();
  return `${TASKS_FOLDER}/task-${shortId}-${slug}/${ts}-${cleanName}`;
}

/**
 * Faz upload de um arquivo como anexo de uma tarefa.
 * - Sobe no B2 via signed URL do servidor
 * - Registra em task_attachments
 * - Garante que a pasta "Tarefas" existe no Drive (opcionalmente por workspace)
 */
export async function uploadTaskAttachment(
  task: { id: string; title: string; workspace_id?: string | null },
  file: File,
  onProgress?: (pct: number) => void
): Promise<TaskAttachment> {
  // 1. Solicita signed URL ao servidor
  const storagePath = buildTaskAttachmentPath(task.id, task.title, file.name);
  const apiBase = getApiBase();

  let res: Response;
  try {
    res = await fetch(`${apiBase}/api/upload-url`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: file.name,
        contentType: file.type || 'application/octet-stream',
        size: file.size,
        category: storagePath.split('/')[0], // "Tarefas"
        version: 1,
        customPath: storagePath, // se o servidor suportar
      }),
    });
  } catch (err: any) {
    const msg = err?.message || '';
    if (msg.includes('fetch') || err?.name === 'TypeError') {
      throw new Error('Servidor de upload indisponível. Em desenvolvimento, inicie o servidor (npm run server ou porta 4000).');
    }
    throw err;
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.message || errBody.error || 'Falha ao gerar URL de upload');
  }
  const { signedUrl, key, publicUrl, contentType: signedType } = await res.json();

  // 2. Upload direto ao B2
  const uploadRes = await fetch(signedUrl, {
    method: 'PUT',
    body: file,
    headers: {
      'Content-Type': signedType || file.type || 'application/octet-stream',
    },
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text().catch(() => '');
    throw new Error(`Falha no upload B2: ${uploadRes.status} ${errText}`);
  }

  // 3. Determina tipo do arquivo
  let fileType = 'doc';
  if (file.type.startsWith('image/')) fileType = 'image';
  else if (file.type === 'application/pdf') fileType = 'pdf';
  else if (file.type.includes('spreadsheet') || file.name.endsWith('.xlsx')) fileType = 'xlsx';
  else if (file.type.startsWith('video/')) fileType = 'video';

  // 4. Formata tamanho
  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  // 5. Garante que a pasta "Tarefas" existe no Drive (uma única pasta global; workspace_id não usado no upsert por limite de unique em name)
  await supabase.from('drive_folders').upsert([{ name: TASKS_FOLDER, icon: 'task_alt' }], { onConflict: 'name' });

  // 6. Registra em task_attachments (pendente de aprovação)
  const { data: { user } } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('task_attachments')
    .insert({
      task_id: task.id,
      file_name: file.name,
      storage_path: key || storagePath,
      url: publicUrl,
      size: formatSize(file.size),
      file_type: fileType,
      mime_type: file.type,
      created_by: user?.id,
      approval_status: 'pending',
      version_number: 1,
      is_latest: true,
    })
    .select()
    .single();

  if (error) throw error;

  // 7. Registra também no Drive de arquivos (pasta Tarefas) para aparecer no Drive
  const driveRow: Record<string, unknown> = {
    name: file.name,
    type: fileType,
    size: formatSize(file.size),
    category: TASKS_FOLDER,
    sub_category: `Tarefa ${task.id.slice(0, 8)}`,
    url: publicUrl,
    storage_path: key || storagePath,
    thumbnail: fileType === 'image' ? publicUrl : null,
    metadata: `Anexo da tarefa`,
    approval_status: 'pending',
    is_latest: true,
    version_number: 1,
  };
  if (task.workspace_id) driveRow.workspace_id = task.workspace_id;
  await supabase.from('drive_files').insert(driveRow).then(() => {}).catch((e) => console.warn('drive_files insert (anexo):', e?.message));

  return data as TaskAttachment;
}

/** Upload de nova versão do mesmo arquivo (agrupa por parent_id) */
export async function uploadNewVersion(
  task: { id: string; title: string },
  parentAttachment: TaskAttachment,
  file: File
): Promise<TaskAttachment> {
  const parentId = parentAttachment.parent_id || parentAttachment.id;
  const { data: versions } = await supabase
    .from('task_attachments')
    .select('version_number')
    .or(`id.eq.${parentId},parent_id.eq.${parentId}`);
  const nextVersion = (versions?.length ? Math.max(...versions.map((v: any) => v.version_number || 1)) : parentAttachment.version_number || 1) + 1;

  await supabase
    .from('task_attachments')
    .update({ is_latest: false })
    .or(`id.eq.${parentId},parent_id.eq.${parentId}`);

  const created = await uploadTaskAttachment(task, file);
  await supabase
    .from('task_attachments')
    .update({
      parent_id: parentId,
      version_number: nextVersion,
      is_latest: true,
    })
    .eq('id', created.id);

  return { ...created, parent_id: parentId, version_number: nextVersion, is_latest: true };
}

/** Aprova um anexo: fica como aprovado e versão em uso; as outras versões do mesmo grupo são removidas (B2 + DB). */
export async function approveTaskAttachment(attachment: TaskAttachment): Promise<void> {
  const parentId = attachment.parent_id || attachment.id;
  const { data: group } = await supabase
    .from('task_attachments')
    .select('id, storage_path')
    .or(`id.eq.${parentId},parent_id.eq.${parentId}`);

  await supabase
    .from('task_attachments')
    .update({ approval_status: 'approved', is_latest: true })
    .eq('id', attachment.id);

  const toRemove = (group || []).filter((r: any) => r.id !== attachment.id);
  for (const row of toRemove) {
    try {
      await fetch(`${getApiBase()}/api/delete-file`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: row.storage_path, fileId: row.id, deleteAll: false }),
      });
      await supabase.from('task_attachments').delete().eq('id', row.id);
    } catch (_) {}
  }
}

/** Rejeita um anexo: remove do B2 e do banco. */
export async function rejectTaskAttachment(attachment: TaskAttachment): Promise<void> {
  await deleteTaskAttachment(attachment);
}

/** Busca todos os anexos de uma tarefa com URLs assinadas */
export async function getTaskAttachments(taskId: string): Promise<TaskAttachment[]> {
  const { data, error } = await supabase
    .from('task_attachments')
    .select('*')
    .eq('task_id', taskId)
    .order('created_at', { ascending: false });

  if (error) return [];

  // Renova URLs assinadas para cada arquivo
  const withUrls = await Promise.all((data || []).map(async (att) => {
    if (att.storage_path) {
      try {
        const res = await fetch(`${getApiBase()}/api/signed-url?key=${encodeURIComponent(att.storage_path)}`);
        if (res.ok) {
          const { url } = await res.json();
          return { ...att, url };
        }
      } catch { /* mantém URL original */ }
    }
    return att;
  }));

  return withUrls as TaskAttachment[];
}

/** Deleta um anexo do B2 e do banco */
export async function deleteTaskAttachment(attachment: TaskAttachment): Promise<void> {
  await fetch(`${getApiBase()}/api/delete-file`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key: attachment.storage_path, fileId: attachment.id, deleteAll: false }),
  });
  await supabase.from('task_attachments').delete().eq('id', attachment.id);
}
