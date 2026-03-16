import { supabase } from './supabase';
import { TaskUser } from './taskService';

// =====================================================
// TIPOS
// =====================================================

export interface TaskComment {
  id: string;
  task_id: string;
  author_id?: string;
  content: string;
  content_plain?: string;
  is_edited: boolean;
  created_at: string;
  updated_at: string;
  author?: TaskUser;
}

// Formato de menção no texto: @[Nome](uuid)
const MENTION_REGEX = /@\[([^\]]+)\]\(([^)]+)\)/g;

// =====================================================
// COMENTÁRIOS - CRUD
// =====================================================

/** Busca todos os comentários de uma tarefa */
export async function getComments(taskId: string): Promise<TaskComment[]> {
  const { data, error } = await supabase
    .from('task_comments')
    .select('*, author:task_users_list(id, email, full_name, avatar_url)')
    .eq('task_id', taskId)
    .order('created_at', { ascending: true });
  if (error) return [];
  return (data ?? []) as TaskComment[];
}

/** Adiciona um comentário e processa as @menções */
export async function addComment(taskId: string, content: string): Promise<TaskComment | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const contentPlain = content
    .replace(/<[^>]+>/g, '') // remove HTML tags
    .replace(/@\[([^\]]+)\]\([^)]+\)/g, '@$1'); // transforma @[Nome](id) → @Nome

  const { data: comment, error } = await supabase
    .from('task_comments')
    .insert({
      task_id: taskId,
      author_id: user.id,
      content,
      content_plain: contentPlain,
    })
    .select('*, author:task_users_list(id, email, full_name, avatar_url)')
    .single();

  if (error) throw error;

  // Processa @menções e cria notificações
  const mentionedIds: string[] = [];
  let match: RegExpExecArray | null;
  const regex = new RegExp(MENTION_REGEX.source, 'g'); // reseta o índice
  while ((match = regex.exec(content)) !== null) {
    const mentionedId = match[2];
    if (mentionedId !== user.id && !mentionedIds.includes(mentionedId)) {
      mentionedIds.push(mentionedId);
    }
  }

  if (mentionedIds.length > 0 && comment) {
    // Registra menções
    await supabase.from('task_mentions').insert(
      mentionedIds.map(mentionedUserId => ({
        comment_id: comment.id,
        task_id: taskId,
        mentioned_user_id: mentionedUserId,
      }))
    );

    // Cria notificações
    await supabase.from('task_notifications').insert(
      mentionedIds.map(mentionedUserId => ({
        user_id: mentionedUserId,
        task_id: taskId,
        comment_id: comment.id,
        type: 'mention',
        message: `você foi mencionado em um comentário`,
      }))
    );
  }

  // Loga atividade
  await supabase.from('task_activity_log').insert({
    task_id: taskId,
    actor_id: user.id,
    action: 'commented',
    new_value: { preview: contentPlain.slice(0, 80) },
  });

  return comment as TaskComment;
}

/** Edita um comentário existente */
export async function editComment(commentId: string, newContent: string): Promise<void> {
  const contentPlain = newContent
    .replace(/<[^>]+>/g, '')
    .replace(/@\[([^\]]+)\]\([^)]+\)/g, '@$1');

  const { error } = await supabase
    .from('task_comments')
    .update({ content: newContent, content_plain: contentPlain, is_edited: true })
    .eq('id', commentId);
  if (error) throw error;
}

/** Deleta um comentário */
export async function deleteComment(commentId: string): Promise<void> {
  const { error } = await supabase.from('task_comments').delete().eq('id', commentId);
  if (error) throw error;
}

// =====================================================
// HELPERS PARA RENDERIZAR MENÇÕES
// =====================================================

/**
 * Converte o texto com menções @[Nome](id) para HTML formatado.
 * Menções ficam em azul, clicáveis.
 */
export function renderMentions(content: string): string {
  return content.replace(
    /@\[([^\]]+)\]\(([^)]+)\)/g,
    (_, name) =>
      `<span class="mention-chip">@${name}</span>`
  );
}

/**
 * Converte o texto com menções para texto puro legível.
 */
export function mentionsToPlainText(content: string): string {
  return content.replace(/@\[([^\]]+)\]\([^)]+\)/g, '@$1');
}
