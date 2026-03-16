import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  uploadTaskAttachment,
  getTaskAttachments,
  deleteTaskAttachment,
  approveTaskAttachment,
  rejectTaskAttachment,
  uploadNewVersion,
  TaskAttachment,
} from '../../services/attachmentService';

interface AttachmentSectionProps {
  task: { id: string; title: string };
}

function fileIcon(type: string) {
  const icons: Record<string, { icon: string; color: string }> = {
    image:  { icon: 'image', color: 'text-blue-500 bg-blue-50 dark:bg-blue-900/20' },
    pdf:    { icon: 'picture_as_pdf', color: 'text-red-500 bg-red-50 dark:bg-red-900/20' },
    xlsx:   { icon: 'table_view', color: 'text-green-600 bg-green-50 dark:bg-green-900/20' },
    video:  { icon: 'movie', color: 'text-purple-500 bg-purple-50 dark:bg-purple-900/20' },
    doc:    { icon: 'description', color: 'text-blue-700 bg-blue-50 dark:bg-blue-900/20' },
  };
  return icons[type] ?? { icon: 'draft', color: 'text-gray-500 bg-gray-50 dark:bg-gray-800' };
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_IMAGE_TYPES = ['image/svg+xml', 'image/png', 'image/jpeg', 'image/jpg', 'image/gif'];
const ALLOWED_EXTENSIONS = ['.svg', '.png', '.jpg', '.jpeg', '.gif', '.pdf', '.xlsx', '.xls', '.doc', '.docx', '.mp4', '.webm'];

function isAllowedFile(file: File): { ok: boolean; message?: string } {
  if (file.size > MAX_FILE_SIZE) {
    return { ok: false, message: `"${file.name}" excede 10MB.` };
  }
  const isImage = file.type.startsWith('image/') || ALLOWED_IMAGE_TYPES.includes(file.type);
  const ext = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
  const allowed = isImage || ALLOWED_EXTENSIONS.some(e => ext === e);
  if (!allowed) {
    return { ok: false, message: `Tipo não permitido: ${file.name}. Use imagens (SVG, PNG, JPG, GIF), PDF, planilhas ou vídeos.` };
  }
  return { ok: true };
}

function formatSize(bytes: number) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

const AttachmentSection: React.FC<AttachmentSectionProps> = ({ task }) => {
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [preview, setPreview] = useState<TaskAttachment | null>(null);
  const [error, setError] = useState('');
  const [uploadingNewVersionFor, setUploadingNewVersionFor] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const newVersionInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await getTaskAttachments(task.id);
    setAttachments(data);
    setLoading(false);
  }, [task.id]);

  useEffect(() => { load(); }, [load]);

  const addPendingFiles = (files: File[]) => {
    const list: File[] = [];
    for (const file of files) {
      const check = isAllowedFile(file);
      if (!check.ok) {
        setError(check.message || 'Arquivo não permitido.');
        return;
      }
      list.push(file);
    }
    setError('');
    setPendingFiles(prev => [...prev, ...list]);
  };

  const removePendingFile = (index: number) => {
    setPendingFiles(prev => prev.filter((_, i) => i !== index));
  };

  const uploadFiles = async (files: File[]) => {
    if (!files.length) return;
    setUploading(true);
    setError('');
    setUploadProgress(0);
    const total = files.length;
    let done = 0;
    for (const file of files) {
      try {
        await uploadTaskAttachment(task, file, undefined);
        done++;
        setUploadProgress(Math.round((done / total) * 100));
      } catch (err: any) {
        setError(`Erro ao enviar "${file.name}": ${err.message}`);
      }
    }
    setUploading(false);
    setUploadProgress(0);
    load();
  };

  const handleSendPending = async () => {
    if (!pendingFiles.length) return;
    await uploadFiles(pendingFiles);
    setPendingFiles([]);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []) as File[];
    addPendingFiles(files);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files) as File[];
    if (!files.length) return;
    for (const file of files) {
      const check = isAllowedFile(file);
      if (!check.ok) {
        setError(check.message || 'Arquivo não permitido.');
        return;
      }
    }
    setError('');
    uploadFiles(files);
  };

  const handleDelete = async (att: TaskAttachment) => {
    setDeletingId(att.id);
    await deleteTaskAttachment(att);
    setDeletingId(null);
    load();
  };

  const handleApprove = async (att: TaskAttachment) => {
    setActioningId(att.id);
    await approveTaskAttachment(att);
    setActioningId(null);
    load();
  };

  const handleReject = async (att: TaskAttachment) => {
    setActioningId(att.id);
    await rejectTaskAttachment(att);
    setActioningId(null);
    load();
  };

  const handleNewVersionClick = (attId: string) => {
    setUploadingNewVersionFor(attId);
    newVersionInputRef.current?.click();
  };

  const handleNewVersionFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = (e.target.files ?? [])[0];
    if (!file || !uploadingNewVersionFor) {
      setUploadingNewVersionFor(null);
      if (newVersionInputRef.current) newVersionInputRef.current.value = '';
      return;
    }
    const parent = attachments.find(a => a.id === uploadingNewVersionFor);
    if (!parent) {
      setUploadingNewVersionFor(null);
      if (newVersionInputRef.current) newVersionInputRef.current.value = '';
      return;
    }
    const check = isAllowedFile(file);
    if (!check.ok) {
      setError(check.message || 'Arquivo não permitido.');
      setUploadingNewVersionFor(null);
      if (newVersionInputRef.current) newVersionInputRef.current.value = '';
      return;
    }
    setUploading(true);
    setError('');
    try {
      await uploadNewVersion(task, parent, file);
      load();
    } catch (err: any) {
      setError(err?.message || 'Erro ao enviar nova versão.');
    } finally {
      setUploading(false);
      setUploadingNewVersionFor(null);
      if (newVersionInputRef.current) newVersionInputRef.current.value = '';
    }
  };

  const statusBadge = (att: TaskAttachment) => {
    const status = att.approval_status || 'pending';
    const labels = { pending: 'Pendente', approved: 'Aprovado', rejected: 'Rejeitado' };
    const colors = {
      pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
      approved: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
      rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
    };
    return (
      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${colors[status]}`}>
        {labels[status]}
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 mb-1">
        <span className="material-symbols-outlined text-[20px] text-gray-400">attach_file</span>
        <h3 className="text-sm font-bold text-gray-900 dark:text-white">Anexos</h3>
        {attachments.length > 0 && (
          <span className="bg-gray-100 dark:bg-gray-800 text-gray-500 text-[10px] font-bold px-2 py-0.5 rounded-full">
            {attachments.length}
          </span>
        )}
        <span className="ml-auto text-[10px] text-gray-400 font-medium">Salvo em B2 › Tarefas</span>
      </div>

      {/* Drop Zone + Prévia antes de enviar */}
      <div
        onDragOver={e => { e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'copy'; setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !uploading && fileInputRef.current?.click()}
        className={`relative flex flex-col items-center justify-center gap-3 p-6 rounded-2xl border-2 border-dashed cursor-pointer transition-all ${
          dragging ? 'border-primary bg-primary/5 scale-[1.01]' : 'border-gray-200 dark:border-gray-700 hover:border-primary/50 hover:bg-primary/5'
        } ${uploading ? 'pointer-events-none opacity-60' : ''}`}
      >
        <input ref={fileInputRef} type="file" multiple className="hidden"
          accept=".svg,.png,.jpg,.jpeg,.gif,.pdf,.xlsx,.xls,.doc,.docx,image/svg+xml,image/png,image/jpeg,image/gif"
          onChange={handleInputChange}
        />
        {uploading ? (
          <div className="flex flex-col items-center gap-3 w-full">
            <span className="material-symbols-outlined text-3xl text-primary animate-bounce">cloud_upload</span>
            <p className="text-sm font-bold text-primary">Enviando... {uploadProgress}%</p>
            <div className="w-full max-w-xs h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        ) : (
          <>
            <div className="size-12 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="material-symbols-outlined text-2xl text-primary">cloud_upload</span>
            </div>
            <p className="text-sm font-bold text-gray-700 dark:text-gray-300">
              Arraste vários arquivos ou <span className="text-primary">clique para selecionar</span>
            </p>
            <p className="text-xs text-gray-400">SVG, PNG, JPG, GIF, PDF — até 10MB por arquivo. Depois envie em lote.</p>
          </>
        )}
      </div>

      {/* Prévia dos arquivos selecionados (antes de enviar) */}
      {pendingFiles.length > 0 && !uploading && (
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-4">
          <p className="text-xs font-bold text-gray-500 dark:text-gray-400 mb-3">Prévia — {pendingFiles.length} arquivo(s) para enviar</p>
          <div className="flex flex-wrap gap-2 mb-3">
            {pendingFiles.map((file, i) => (
              <div key={i} className="flex items-center gap-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-2">
                {file.type.startsWith('image/') ? (
                  <img src={URL.createObjectURL(file)} alt="" className="size-10 rounded object-cover" />
                ) : (
                  <div className="size-10 rounded bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                    <span className="material-symbols-outlined text-gray-500">draft</span>
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-900 dark:text-white truncate max-w-[120px]">{file.name}</p>
                  <p className="text-[10px] text-gray-400">{formatSize(file.size)}</p>
                </div>
                <button type="button" onClick={(e) => { e.stopPropagation(); removePendingFile(i); }} className="text-gray-400 hover:text-red-500 p-1">
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={handleSendPending} className="px-4 py-2 bg-primary text-white text-sm font-bold rounded-lg hover:bg-primary-hover">
              Enviar {pendingFiles.length} arquivo(s)
            </button>
            <button type="button" onClick={() => setPendingFiles([])} className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium rounded-lg">
              Limpar
            </button>
          </div>
        </div>
      )}

      <input ref={newVersionInputRef} type="file" className="hidden" accept=".svg,.png,.jpg,.jpeg,.gif,.pdf" onChange={handleNewVersionFile} />

      {error && (
        <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 rounded-xl">
          <span className="material-symbols-outlined text-red-500 text-[18px]">error</span>
          <p className="text-xs text-red-600 dark:text-red-300 font-medium flex-1">{error}</p>
          <button onClick={() => setError('')} className="text-red-400 hover:text-red-600"><span className="material-symbols-outlined text-[16px]">close</span></button>
        </div>
      )}

      {/* Lista de Anexos (com aprovar / rejeitar / nova versão) */}
      {loading ? (
        <div className="flex justify-center py-4">
          <span className="material-symbols-outlined animate-spin text-gray-400">progress_activity</span>
        </div>
      ) : attachments.length === 0 ? (
        <div className="flex flex-col items-center py-6 gap-2 text-center">
          <span className="material-symbols-outlined text-3xl text-gray-300 dark:text-gray-600">attach_file</span>
          <p className="text-sm text-gray-400">Nenhum anexo ainda</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {attachments.map(att => {
            const { icon, color } = fileIcon(att.file_type);
            const isImage = att.file_type === 'image';
            const isPending = (att.approval_status || 'pending') === 'pending';
            const isApproved = att.approval_status === 'approved';
            return (
              <div key={att.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 group hover:border-primary/30 transition-colors">
                {isImage && att.url ? (
                  <img src={att.url} alt={att.file_name} className="size-10 rounded-lg object-cover flex-shrink-0 border border-gray-200 dark:border-gray-700" />
                ) : (
                  <div className={`size-10 rounded-lg flex items-center justify-center flex-shrink-0 ${color}`}>
                    <span className="material-symbols-outlined text-[20px]">{icon}</span>
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{att.file_name}</p>
                    {att.version_number && att.version_number > 1 && (
                      <span className="text-[10px] text-gray-400 font-medium">v{att.version_number}</span>
                    )}
                    {statusBadge(att)}
                  </div>
                  <p className="text-[11px] text-gray-400">{att.size} · {new Date(att.created_at).toLocaleDateString('pt-BR')}</p>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {isPending && (
                    <>
                      <button title="Aprovar" onClick={() => handleApprove(att)} disabled={actioningId !== null}
                        className="size-8 rounded-lg flex items-center justify-center text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors disabled:opacity-50">
                        <span className="material-symbols-outlined text-[18px]">check_circle</span>
                      </button>
                      <button title="Rejeitar (excluir)" onClick={() => handleReject(att)} disabled={actioningId !== null}
                        className="size-8 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors disabled:opacity-50">
                        <span className="material-symbols-outlined text-[18px]">cancel</span>
                      </button>
                    </>
                  )}
                  <button title="Nova versão" onClick={() => handleNewVersionClick(att.id)} disabled={uploading || uploadingNewVersionFor !== null}
                    className="size-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors disabled:opacity-50">
                    <span className="material-symbols-outlined text-[18px]">upload_file</span>
                  </button>
                  {isImage && att.url && (
                    <button title="Visualizar" onClick={() => setPreview(att)}
                      className="size-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                      <span className="material-symbols-outlined text-[18px]">visibility</span>
                    </button>
                  )}
                  {att.url && (
                    <a href={att.url} download={att.file_name} target="_blank" rel="noreferrer" title="Download"
                      className="size-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-green-500 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors">
                      <span className="material-symbols-outlined text-[18px]">download</span>
                    </a>
                  )}
                  {deletingId === att.id ? (
                    <span className="material-symbols-outlined animate-spin text-gray-400 text-[18px]">progress_activity</span>
                  ) : (
                    <button title="Excluir" onClick={() => handleDelete(att)}
                      className="size-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {preview && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={() => setPreview(null)}>
          <div className="relative max-w-3xl max-h-[85vh] rounded-2xl overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>
            <img src={preview.url} alt={preview.file_name} className="max-h-[80vh] max-w-full object-contain" />
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 px-4 py-3 flex justify-between items-center">
              <p className="text-white text-sm font-semibold">{preview.file_name}</p>
              <a href={preview.url} download={preview.file_name} className="text-white text-xs font-bold px-3 py-1 bg-white/20 rounded-lg hover:bg-white/30">Download</a>
            </div>
            <button onClick={() => setPreview(null)} className="absolute top-3 right-3 size-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80">
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttachmentSection;
