import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react';
import { supabase } from '../../services/supabase';
import {
  getComments,
  addComment,
  deleteComment,
  editComment,
  renderMentions,
  TaskComment,
} from '../../services/commentService';
import { searchUsers, TaskUser } from '../../services/taskService';

interface CommentSectionProps {
  taskId: string;
}

// Formata tempo relativo
function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (m < 1) return 'agora';
  if (m < 60) return `${m}min atrás`;
  if (h < 24) return `${h}h atrás`;
  if (d < 7) return `${d}d atrás`;
  return new Date(dateStr).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

// Converte @[Nome](id) em chips coloridos para exibição
function CommentContent({ content }: { content: string }) {
  const html = renderMentions(content);
  return (
    <p
      className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed whitespace-pre-wrap"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

// Avatar com iniciais ou foto
function Avatar({ user, size = 'sm' }: { user?: { full_name?: string; avatar_url?: string; email?: string }; size?: 'sm' | 'md' }) {
  const name = user?.full_name || user?.email || '?';
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const colors = ['bg-blue-500', 'bg-purple-500', 'bg-green-500', 'bg-orange-500', 'bg-pink-500'];
  const color = colors[name.charCodeAt(0) % colors.length];
  const sz = size === 'sm' ? 'size-8 text-xs' : 'size-10 text-sm';

  if (user?.avatar_url) {
    return (
      <img
        src={user.avatar_url}
        alt={name}
        className={`${sz} rounded-full object-cover border-2 border-white dark:border-gray-900 shadow-sm flex-shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${sz} ${color} rounded-full flex items-center justify-center text-white font-bold border-2 border-white dark:border-gray-900 shadow-sm flex-shrink-0`}
    >
      {initials}
    </div>
  );
}

// Dropdown de @menção
function MentionDropdown({
  users,
  onSelect,
  query,
}: {
  users: TaskUser[];
  onSelect: (u: TaskUser) => void;
  query: string;
}) {
  if (users.length === 0) return null;
  return (
    <div className="absolute z-50 bottom-full mb-1 left-0 w-64 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
      <div className="px-3 py-2 bg-gray-50 dark:bg-gray-750 border-b border-gray-100 dark:border-gray-700">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Mencionar usuário</p>
      </div>
      {users.map(u => (
        <button
          key={u.id}
          type="button"
          onMouseDown={e => { e.preventDefault(); onSelect(u); }}
          className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-primary/5 dark:hover:bg-primary/10 transition-colors text-left"
        >
          <Avatar user={u} size="sm" />
          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">
              {u.full_name || 'Sem nome'}
            </p>
            <p className="text-xs text-gray-400">{u.email}</p>
          </div>
        </button>
      ))}
    </div>
  );
}

const CommentSection: React.FC<CommentSectionProps> = ({ taskId }) => {
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [text, setText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // Estado de @menção
  const [mentionSearch, setMentionSearch] = useState('');
  const [mentionUsers, setMentionUsers] = useState<TaskUser[]>([]);
  const [showMentionDrop, setShowMentionDrop] = useState(false);
  const [mentionStart, setMentionStart] = useState(-1);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Carrega comentários
  const loadComments = useCallback(async () => {
    setLoading(true);
    const data = await getComments(taskId);
    setComments(data);
    setLoading(false);
  }, [taskId]);

  useEffect(() => {
    loadComments();
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id ?? null);
    });

    // Realtime: escuta novos comentários
    const channel = supabase
      .channel(`comments-${taskId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'task_comments', filter: `task_id=eq.${taskId}` },
        () => loadComments()
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [taskId, loadComments]);

  // Lida com digitação e detecta @
  const handleTextChange = async (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setText(val);
    const pos = e.target.selectionStart ?? 0;

    // Detecta se está digitando @
    const slice = val.slice(0, pos);
    const atIdx = slice.lastIndexOf('@');

    if (atIdx !== -1 && atIdx >= mentionStart - 1) {
      const query = slice.slice(atIdx + 1);
      if (query.length >= 0 && !query.includes(' ')) {
        setMentionSearch(query);
        setMentionStart(atIdx);
        setShowMentionDrop(true);
        const users = await searchUsers(query);
        setMentionUsers(users);
        return;
      }
    }
    setShowMentionDrop(false);
  };

  // Seleciona um usuário na @menção
  const handleSelectMention = (user: TaskUser) => {
    const before = text.slice(0, mentionStart);
    const after = text.slice(mentionStart + 1 + mentionSearch.length);
    const mention = `@[${user.full_name || user.email}](${user.id})`;
    const newText = before + mention + ' ' + after;
    setText(newText);
    setShowMentionDrop(false);
    setMentionSearch('');
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Escape') {
      setShowMentionDrop(false);
    }
    // Ctrl+Enter ou Cmd+Enter envia
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  // Envia comentário
  const handleSubmit = async () => {
    if (!text.trim() || submitting) return;
    setSubmitting(true);
    try {
      await addComment(taskId, text.trim());
      setText('');
    } catch (err) {
      console.error('Erro ao comentar:', err);
    } finally {
      setSubmitting(false);
    }
  };

  // Salva edição
  const handleSaveEdit = async (commentId: string) => {
    if (!editText.trim()) return;
    await editComment(commentId, editText.trim());
    setEditingId(null);
    loadComments();
  };

  // Deleta
  const handleDelete = async (commentId: string) => {
    await deleteComment(commentId);
    setDeletingId(null);
    loadComments();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 mb-1">
        <span className="material-symbols-outlined text-[20px] text-gray-400">chat</span>
        <h3 className="text-sm font-bold text-gray-900 dark:text-white">
          Comentários
        </h3>
        {comments.length > 0 && (
          <span className="bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
            {comments.length}
          </span>
        )}
      </div>

      {/* Lista de comentários */}
      <div className="flex flex-col gap-4">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <span className="material-symbols-outlined animate-spin text-gray-400">progress_activity</span>
          </div>
        ) : comments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
            <span className="material-symbols-outlined text-3xl text-gray-300 dark:text-gray-600">chat_bubble_outline</span>
            <p className="text-sm text-gray-400 font-medium">Nenhum comentário ainda.</p>
            <p className="text-xs text-gray-300 dark:text-gray-600">Seja o primeiro a comentar!</p>
          </div>
        ) : (
          comments.map(comment => (
            <div key={comment.id} className="flex gap-3 group">
              <Avatar user={comment.author} size="sm" />
              <div className="flex-1 min-w-0">
                <div className="bg-gray-50 dark:bg-gray-800 rounded-2xl rounded-tl-none px-4 py-3">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900 dark:text-white">
                        {comment.author?.full_name || comment.author?.email || 'Usuário'}
                      </span>
                      {comment.is_edited && (
                        <span className="text-[10px] text-gray-400 font-medium italic">(editado)</span>
                      )}
                    </div>
                    <span className="text-[11px] text-gray-400 font-medium whitespace-nowrap">
                      {timeAgo(comment.created_at)}
                    </span>
                  </div>

                  {editingId === comment.id ? (
                    <div className="flex flex-col gap-2 mt-1">
                      <textarea
                        value={editText}
                        onChange={e => setEditText(e.target.value)}
                        className="w-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-primary/20 resize-none outline-none"
                        rows={3}
                        autoFocus
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleSaveEdit(comment.id)}
                          className="px-3 py-1.5 bg-primary text-white text-xs font-bold rounded-lg hover:bg-primary/90 transition-colors"
                        >
                          Salvar
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1.5 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs font-bold rounded-lg hover:bg-gray-300 transition-colors"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <CommentContent content={comment.content} />
                  )}
                </div>

                {/* Ações do comentário */}
                {currentUserId === comment.author_id && editingId !== comment.id && (
                  <div className="flex items-center gap-3 mt-1.5 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => { setEditingId(comment.id); setEditText(comment.content); }}
                      className="flex items-center gap-1 text-[11px] font-bold text-gray-400 hover:text-blue-500 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[14px]">edit</span>
                      Editar
                    </button>
                    {deletingId === comment.id ? (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-red-500 font-bold">Confirmar?</span>
                        <button onClick={() => handleDelete(comment.id)} className="text-[11px] font-bold text-red-500 hover:text-red-700">Sim</button>
                        <button onClick={() => setDeletingId(null)} className="text-[11px] font-bold text-gray-400 hover:text-gray-600">Não</button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setDeletingId(comment.id)}
                        className="flex items-center gap-1 text-[11px] font-bold text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[14px]">delete</span>
                        Excluir
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Input de novo comentário */}
      <div className="relative flex gap-3 mt-2 pt-4 border-t border-gray-100 dark:border-gray-800">
        <MentionDropdown
          users={mentionUsers}
          onSelect={handleSelectMention}
          query={mentionSearch}
        />
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={handleTextChange}
            onKeyDown={handleKeyDown}
            placeholder="Escreva um comentário... Use @ para mencionar alguém (Ctrl+Enter para enviar)"
            rows={3}
            className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl px-4 py-3 text-sm text-gray-700 dark:text-gray-200 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:ring-2 focus:ring-primary/20 focus:border-primary/50 resize-none outline-none transition-all"
          />
          <div className="absolute bottom-3 right-3 flex items-center gap-2">
            <span className="text-[10px] text-gray-300 dark:text-gray-600 font-medium select-none">
              Ctrl+Enter
            </span>
          </div>
        </div>
        <button
          onClick={handleSubmit}
          disabled={!text.trim() || submitting}
          className="self-end size-10 rounded-xl bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/20 hover:bg-primary/90 hover:scale-105 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 transition-all flex-shrink-0"
        >
          {submitting ? (
            <span className="material-symbols-outlined text-[20px] animate-spin">progress_activity</span>
          ) : (
            <span className="material-symbols-outlined text-[20px]">send</span>
          )}
        </button>
      </div>
    </div>
  );
};

export default CommentSection;
