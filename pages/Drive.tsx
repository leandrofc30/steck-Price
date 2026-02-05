import React, { useState, useMemo, useEffect, useRef } from 'react';
import { FileItem } from '../types';
import { supabase } from '../services/supabase';

interface Folder {
  name: string;
  icon: string;
}

interface Toast {
  message: string;
  type: 'success' | 'error';
}

interface ConfirmData {
  title: string;
  message: string;
  onConfirm: () => void;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
}

const Drive: React.FC = () => {
  const [currentFolder, setCurrentFolder] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [activeType, setActiveType] = useState<'all' | FileItem['type']>('all');
  const [activeSubCategory, setActiveSubCategory] = useState('Todos');
  const [isUploading, setIsUploading] = useState(false);
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [showHistory, setShowHistory] = useState<string | null>(null); // Parent ID or File ID
  const [fileHistory, setFileHistory] = useState<FileItem[]>([]);
  const [isUploadingVersion, setIsUploadingVersion] = useState(false);
  const [fileToVersion, setFileToVersion] = useState<FileItem | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [files, setFiles] = useState<FileItem[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Custom Notifications & Confirmations
  const [toast, setToast] = useState<Toast | null>(null);
  const [confirmData, setConfirmData] = useState<ConfirmData | null>(null);

  // Approval System States
  const [rejectionFeedback, setRejectionFeedback] = useState<{ fileId: string, text: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const getSignedDownloadUrl = async (key: string): Promise<string> => {
    try {
      const response = await fetch(`/api/signed-url?key=${encodeURIComponent(key)}`);
      if (!response.ok) throw new Error('Failed to get signed URL');
      const { url } = await response.json();
      return url;
    } catch (error) {
      console.error('Error fetching signed URL:', error);
      return '';
    }
  };

  const fetchDriveData = async () => {
    try {
      setIsLoading(true);
      const { data: foldersData, error: foldersError } = await supabase
        .from('drive_folders')
        .select('*')
        .order('name');
      if (foldersError) throw foldersError;
      setFolders(foldersData || []);

      // Fetch from our new backend which already includes Signed URLs
      const filesResponse = await fetch('/api/files');
      if (!filesResponse.ok) throw new Error('Failed to fetch files');
      const filesData = await filesResponse.json();

      const mappedFiles: FileItem[] = filesData.map((f: any) => ({
        id: f.id,
        name: f.name,
        type: f.type,
        size: f.size,
        date: new Date(f.created_at).toLocaleDateString('pt-BR'),
        category: f.category,
        subCategory: f.sub_category,
        url: f.url,
        thumbnail: f.thumbnail,
        metadata: f.metadata,
        storage_path: f.storage_path,
        parent_id: f.parent_id,
        version_number: f.version_number,
        is_latest: f.is_latest,
        approval_status: f.approval_status,
        feedback: f.feedback,
        approved_at: f.approved_at,
        scheduled_deletion_date: f.scheduled_deletion_date ? new Date(f.scheduled_deletion_date).toLocaleDateString('pt-BR') : undefined
      }));
      setFiles(mappedFiles);
    } catch (error) {
      console.error('Error fetching drive data:', error);
      showToast('Erro ao carregar dados do Drive', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchFileHistory = async (parentId: string) => {
    try {
      const historyResponse = await fetch(`/api/files/history?parentId=${parentId}`);
      if (!historyResponse.ok) throw new Error('Failed to fetch history');
      const data = await historyResponse.json();

      const mappedHistory: FileItem[] = (data || []).map((f: any) => ({
        id: f.id,
        name: f.name,
        type: f.type,
        size: f.size,
        date: new Date(f.created_at).toLocaleDateString('pt-BR'),
        category: f.category,
        subCategory: f.sub_category,
        url: f.url,
        thumbnail: f.thumbnail,
        metadata: f.metadata,
        storage_path: f.storage_path,
        parent_id: f.parent_id,
        version_number: f.version_number,
        is_latest: f.is_latest,
        approval_status: f.approval_status,
        feedback: f.feedback,
        approved_at: f.approved_at,
        scheduled_deletion_date: f.scheduled_deletion_date ? new Date(f.scheduled_deletion_date).toLocaleDateString('pt-BR') : undefined
      }));
      setFileHistory(mappedHistory);
    } catch (error) {
      console.error('Error fetching history:', error);
      showToast('Erro ao carregar histórico de versões', 'error');
    }
  };

  useEffect(() => {
    fetchDriveData();
  }, []);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewFile(null);
        setConfirmData(null);
        setRejectionFeedback(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('folder');

  const availableIcons = [
    'folder', 'campaign', 'bolt', 'handshake', 'electric_bolt',
    'lan', 'menu_book', 'ad_units', 'auto_stories', 'shopping_cart',
    'inventory', 'description', 'imagesmode', 'video_library',
    'finance', 'verified_user', 'engineering', 'science', 'badge'
  ];

  const fileTypes = [
    { id: 'all', label: 'Todos', icon: 'grid_view' },
    { id: 'image', label: 'Imagens', icon: 'image' },
    { id: 'pdf', label: 'PDFs', icon: 'picture_as_pdf' },
    { id: 'xlsx', label: 'Planilhas', icon: 'table_view' },
    { id: 'video', label: 'Vídeos', icon: 'movie' },
  ];

  const filteredFiles = useMemo(() => {
    // 1. Filter by folder, search, type and sub-category
    const baseFiltered = files.filter(file => {
      const matchFolder = currentFolder === null || file.category === currentFolder;
      const matchSearch = file.name.toLowerCase().includes(search.toLowerCase());
      const matchType = activeType === 'all' || file.type === activeType;
      const matchSub = activeSubCategory === 'Todos' || file.subCategory === activeSubCategory;
      return matchFolder && matchSearch && matchType && matchSub;
    });

    // 2. Filter to show ONLY ONE version per group in the main view
    // Rule: Show the Approved one. If no Approved one, show the Latest one.
    const uniqueFiles: FileItem[] = [];
    const groupMap = new Map<string, FileItem>();

    baseFiltered.forEach(file => {
      const groupId = file.parent_id || file.id;
      const existing = groupMap.get(groupId);

      if (!existing) {
        groupMap.set(groupId, file);
      } else {
        // Preference: Approved > Latest > version_number
        const currentIsBetter =
          (file.approval_status === 'approved' && existing.approval_status !== 'approved') ||
          (file.is_latest && !existing.is_latest && existing.approval_status !== 'approved');

        if (currentIsBetter) {
          groupMap.set(groupId, file);
        }
      }
    });

    return Array.from(groupMap.values());
  }, [files, currentFolder, search, activeType, activeSubCategory]);

  const dynamicSubCategories = useMemo(() => {
    if (!currentFolder) return ['Todos'];
    const relevantFiles = files.filter(f => f.category === currentFolder);
    const subs = new Set<string>();
    subs.add('Todos');
    relevantFiles.forEach(f => {
      if (f.subCategory) subs.add(f.subCategory);
    });
    return Array.from(subs);
  }, [files, currentFolder]);

  const getFileIcon = (type: FileItem['type']) => {
    switch (type) {
      case 'pdf': return { icon: 'picture_as_pdf', color: 'text-red-500 bg-red-50 dark:bg-red-900/20' };
      case 'xlsx': return { icon: 'table_view', color: 'text-green-600 bg-green-50 dark:bg-green-900/20' };
      case 'image': return { icon: 'image', color: 'text-blue-500 bg-blue-50 dark:bg-blue-900/20' };
      case 'doc': return { icon: 'description', color: 'text-blue-700 bg-blue-50 dark:bg-blue-900/20' };
      case 'video': return { icon: 'movie', color: 'text-purple-500 bg-purple-50 dark:bg-purple-900/20' };
      default: return { icon: 'draft', color: 'text-gray-500 bg-gray-50 dark:bg-gray-900/20' };
    }
  };

  const handleFolderClick = (folderName: string) => {
    setCurrentFolder(folderName);
    setSearch('');
    setActiveType('all');
    setActiveSubCategory('Todos');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoBack = () => {
    setCurrentFolder(null);
    setSearch('');
    setActiveType('all');
    setActiveSubCategory('Todos');
  };

  const handleDeleteFolder = async (folderName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmData({
      title: 'Excluir Categoria',
      message: `Tem certeza que deseja excluir a categoria "${folderName}"? Todos os arquivos nela contidos perderão a categoria.`,
      confirmText: 'Excluir',
      isDestructive: true,
      onConfirm: async () => {
        try {
          const { error } = await supabase
            .from('drive_folders')
            .delete()
            .eq('name', folderName);
          if (error) throw error;
          showToast(`Categoria "${folderName}" excluída`);
          fetchDriveData();
        } catch (error) {
          console.error('Error deleting folder:', error);
          showToast('Erro ao excluir categoria', 'error');
        } finally {
          setConfirmData(null);
        }
      }
    });
  };

  const handleDeleteFile = async (file: FileItem, e: React.MouseEvent, forceAll: boolean = false) => {
    e.stopPropagation();

    // Se estivermos dentro do Modal de Histórico E não for um clique no Card Principal
    const inHistory = !!showHistory;
    const parentId = file.parent_id || file.id;

    // Se clicar na lixeira do histórico OU se for uma limpeza manual de versão
    if (inHistory && !forceAll) {
      setConfirmData({
        title: 'Excluir Versão',
        message: `Deseja excluir apenas a versão v${file.version_number} deste arquivo?`,
        confirmText: 'Excluir Versão',
        isDestructive: true,
        onConfirm: async () => {
          try {
            const response = await fetch('/api/delete-file', {
              method: 'DELETE',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                key: file.storage_path,
                fileId: file.id,
                deleteAll: false
              })
            });
            if (!response.ok) throw new Error('Falha ao excluir versão');
            showToast('Versão excluída');
            fetchFileHistory(parentId);
            fetchDriveData();
          } catch (error) {
            showToast('Erro ao excluir versão', 'error');
          } finally {
            setConfirmData(null);
          }
        }
      });
      return;
    }

    // Se clicar no card principal (Delete Everything)
    setConfirmData({
      title: 'Excluir Tudo',
      message: 'Deseja realmente excluir este arquivo e TODAS as suas versões do Backblaze B2?',
      confirmText: 'Excluir Tudo',
      isDestructive: true,
      onConfirm: async () => {
        try {
          const response = await fetch('/api/delete-file', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              deleteAll: true,
              fileGroupId: parentId
            })
          });

          if (!response.ok) throw new Error('Failed to delete group');

          showToast('Arquivo e todas as versões excluídos');
          fetchDriveData();
          if (showHistory) {
            setShowHistory(null);
            setFileToVersion(null);
          }
        } catch (error) {
          console.error('Error deleting file:', error);
          showToast('Erro ao excluir grupo', 'error');
        } finally {
          setConfirmData(null);
        }
      }
    });
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newFolderName.trim()) {
      try {
        const { error } = await supabase
          .from('drive_folders')
          .insert([{ name: newFolderName.trim(), icon: selectedIcon }]);
        if (error) throw error;
        showToast(`Categoria "${newFolderName}" criada`);
        setNewFolderName('');
        setSelectedIcon('folder');
        setIsModalOpen(false);
        fetchDriveData();
      } catch (error) {
        console.error('Error creating folder:', error);
        showToast('Erro ao criar pasta. Verifique se o nome já existe', 'error');
      }
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;
    setIsUploading(true);
    try {
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];

        // 1. Get Signed URL from our backend
        const response = await fetch('/api/upload-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: file.name,
            contentType: file.type || 'application/octet-stream',
            size: file.size,
            category: currentFolder || 'Geral',
            version: 1 // Versão inicial
          })
        });

        if (!response.ok) throw new Error('Failed to get upload URL');
        const { signedUrl, key, publicUrl } = await response.json();

        // 2. Upload directly to B2 using the signed URL
        const fileData = await file.arrayBuffer();
        const uploadResponse = await fetch(signedUrl, {
          method: 'PUT',
          body: fileData,
          headers: {
            'Content-Type': 'application/octet-stream'
          }
        });

        if (!uploadResponse.ok) throw new Error('Failed to upload to B2');

        // 3. Register in Supabase
        let fileType: FileItem['type'] = 'doc';
        if (file.type.startsWith('image/')) fileType = 'image';
        else if (file.type === 'application/pdf') fileType = 'pdf';
        else if (file.type.includes('spreadsheet') || file.name.endsWith('.xlsx')) fileType = 'xlsx';
        else if (file.type.startsWith('video/')) fileType = 'video';

        let metadata = "";
        if (fileType === 'image') metadata = "Imagem";
        if (fileType === 'pdf') metadata = "PDF";

        const { error: dbError } = await supabase.from('drive_files').insert([{
          name: file.name,
          type: fileType,
          size: formatFileSize(file.size),
          category: currentFolder || 'Geral',
          sub_category: 'Uploads',
          url: publicUrl,
          storage_path: key,
          thumbnail: fileType === 'image' ? publicUrl : null,
          metadata: metadata,
          approval_status: 'pending',
          is_latest: true,
          version_number: 1
        }]);
        if (dbError) throw dbError;
      }
      showToast(`${fileList.length} arquivo(s) enviado(s) com segurança`);
      await fetchDriveData();
    } catch (error) {
      console.error('Error in secure upload:', error);
      showToast('Erro no upload seguro. Tente novamente.', 'error');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleUploadNewVersion = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0 || !fileToVersion) return;
    const file = fileList[0];
    setIsUploadingVersion(true);
    try {
      const parentId = fileToVersion.parent_id || fileToVersion.id;
      const latestVersionNumber = fileHistory.length > 0
        ? Math.max(...fileHistory.map(v => v.version_number || 1))
        : (fileToVersion.version_number || 1);
      const nextVersion = latestVersionNumber + 1;

      // 1. Get Signed URL
      const response = await fetch('/api/upload-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: `v${nextVersion}_${file.name}`,
          contentType: file.type || 'application/octet-stream',
          size: file.size,
          category: fileToVersion.category,
          version: nextVersion // Passa a versão para o backend nomear
        })
      });

      if (!response.ok) throw new Error('Failed to get version upload URL');
      const { signedUrl, key, publicUrl } = await response.json();

      // 2. Upload to B2
      const fileData = await file.arrayBuffer();
      const uploadResponse = await fetch(signedUrl, {
        method: 'PUT',
        body: fileData,
        headers: {
          'Content-Type': 'application/octet-stream'
        }
      });

      if (!uploadResponse.ok) throw new Error('Failed to upload version to B2');

      // 3. Register version in Supabase
      // Mark as is_latest: true and others as false
      await supabase.from('drive_files')
        .update({ is_latest: false })
        .or(`id.eq.${parentId},parent_id.eq.${parentId}`);

      const { error: dbError } = await supabase.from('drive_files').insert([{
        name: file.name,
        type: fileToVersion.type,
        size: formatFileSize(file.size),
        category: fileToVersion.category,
        sub_category: fileToVersion.subCategory || 'Recentes',
        url: publicUrl,
        storage_path: key,
        thumbnail: fileToVersion.type === 'image' ? publicUrl : (fileToVersion.type === 'pdf' ? fileToVersion.thumbnail : null),
        metadata: `Versão ${nextVersion}`,
        parent_id: parentId,
        version_number: nextVersion,
        is_latest: true, // A versão nova assume o topo
        approval_status: 'pending'
      }]);
      if (dbError) throw dbError;

      await fetchFileHistory(parentId);
      await fetchDriveData();
      showToast('Nova versão enviada e definida como atual');
    } catch (error) {
      console.error('Error in secure version upload:', error);
      showToast('Erro ao enviar versão segura', 'error');
    } finally {
      setIsUploadingVersion(false);
      if (event.target) (event.target as HTMLInputElement).value = '';
    }
  };

  const handleApprove = async (file: FileItem) => {
    try {
      const parentId = file.parent_id || file.id;
      const deletionDate = new Date();
      // Temporário para teste: 1 minuto em vez de 15 dias
      deletionDate.setMinutes(deletionDate.getMinutes() + 1);

      console.log(`[Approve] Protecting file: ${file.id} as Approved/Latest`);

      // 1. GARANTE A PROTEÇÃO DO APROVADO
      const { error: appError } = await supabase.from('drive_files')
        .update({
          approval_status: 'approved',
          is_latest: true,
          approved_at: new Date().toISOString(),
          scheduled_deletion_date: null // Remove da mira do robô
        })
        .match({ id: file.id }); // Uso match para ser ultra-específico

      if (appError) throw appError;

      // 2. REJEITA O RESTO DO GRUPO (SOMENTE QUEM NÃO É O APROVADO)
      console.log(`[Approve] Rejecting other versions of group: ${parentId}`);

      const { error: rejError } = await supabase.from('drive_files')
        .update({
          is_latest: false,
          approval_status: 'rejected',
          scheduled_deletion_date: deletionDate.toISOString()
        })
        .or(`id.eq.${parentId},parent_id.eq.${parentId}`) // Todo o grupo
        .neq('id', file.id); // MAS NÃO o que acabei de aprovar

      if (rejError) throw rejError;

      showToast('Material aprovado! As outras versões serão removidas em breve.');
      fetchFileHistory(parentId);
      fetchDriveData();
    } catch (error) {
      console.error('Error approving material:', error);
      showToast('Erro ao aprovar material', 'error');
    }
  };

  const handleReject = async (fileId: string, feedback: string) => {
    if (!feedback.trim()) return;
    try {
      await supabase.from('drive_files').update({
        approval_status: 'rejected',
        feedback: feedback
      }).eq('id', fileId);

      showToast('Material rejeitado');
      setRejectionFeedback(null);
      if (showHistory) fetchFileHistory(showHistory);
      fetchDriveData();
    } catch (error) {
      console.error('Error rejecting material:', error);
      showToast('Erro ao rejeitar material', 'error');
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-8 animate-pulse pb-10">
        <div className="flex justify-between items-end">
          <div className="flex flex-col gap-2">
            <div className="h-4 w-32 bg-gray-200 dark:bg-gray-800 rounded-lg"></div>
            <div className="h-10 w-64 bg-gray-200 dark:bg-gray-800 rounded-xl"></div>
          </div>
          <div className="flex gap-3">
            <div className="h-11 w-36 bg-gray-200 dark:bg-gray-800 rounded-xl"></div>
            <div className="h-11 w-32 bg-gray-200 dark:bg-gray-800 rounded-xl"></div>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="aspect-square bg-gray-100 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-800"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[200] animate-in slide-in-from-bottom-4 duration-300">
          <div className={`px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 backdrop-blur-xl border ${toast.type === 'success'
            ? 'bg-emerald-500/90 text-white border-emerald-400/20'
            : 'bg-red-500/90 text-white border-red-400/20'
            }`}>
            <span className="material-symbols-outlined text-[20px]">
              {toast.type === 'success' ? 'check_circle' : 'error'}
            </span>
            <span className="text-sm font-bold tracking-tight">{toast.message}</span>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      {confirmData && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-gray-100 dark:border-gray-800">
            <div className="p-8 flex flex-col items-center text-center">
              <div className={`size-16 rounded-2xl flex items-center justify-center mb-6 ${confirmData.isDestructive ? 'bg-red-50 text-red-500 dark:bg-red-900/20' : 'bg-primary/10 text-primary'
                }`}>
                <span className="material-symbols-outlined text-3xl">
                  {confirmData.isDestructive ? 'report' : 'help'}
                </span>
              </div>
              <h3 className="text-xl font-black text-gray-900 dark:text-white mb-2 leading-tight">{confirmData.title}</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 font-medium leading-relaxed mb-8">{confirmData.message}</p>
              <div className="flex gap-3 w-full">
                <button
                  onClick={() => setConfirmData(null)}
                  className="flex-1 py-3.5 rounded-2xl text-sm font-bold text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 transition-all"
                >
                  {confirmData.cancelText || 'Cancelar'}
                </button>
                <button
                  onClick={confirmData.onConfirm}
                  className={`flex-1 py-3.5 rounded-2xl text-sm font-bold text-white shadow-lg transition-all ${confirmData.isDestructive ? 'bg-red-500 hover:bg-red-600 shadow-red-500/20' : 'bg-primary hover:bg-primary-hover shadow-primary/20'
                    }`}
                >
                  {confirmData.confirmText || 'Confirmar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Feedback Modal */}
      {rejectionFeedback && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-gray-100 dark:border-gray-800">
            <div className="p-8">
              <div className="flex items-center gap-3 mb-6">
                <div className="size-10 rounded-xl bg-red-50 text-red-500 dark:bg-red-900/20 flex items-center justify-center"><span className="material-symbols-outlined">feedback</span></div>
                <h3 className="text-lg font-black text-gray-900 dark:text-white">Motivo da Rejeição</h3>
              </div>
              <textarea
                autoFocus
                className="w-full h-32 p-4 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl text-sm font-medium text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-primary/20 resize-none mb-6"
                placeholder="Explique o que precisa ser corrigido..."
                value={rejectionFeedback.text}
                onChange={(e) => setRejectionFeedback({ ...rejectionFeedback, text: e.target.value })}
              ></textarea>
              <div className="flex gap-3">
                <button onClick={() => setRejectionFeedback(null)} className="flex-1 py-3 rounded-xl text-xs font-bold bg-gray-100 dark:bg-gray-800 text-gray-500">Cancelar</button>
                <button
                  disabled={!rejectionFeedback.text.trim()}
                  onClick={() => handleReject(rejectionFeedback.fileId, rejectionFeedback.text)}
                  className="flex-2 px-8 py-3 rounded-xl text-xs font-bold bg-gray-900 dark:bg-white text-white dark:text-gray-900 disabled:opacity-50"
                >Enviar Rejeição</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          {currentFolder ? (
            <div className="flex items-center gap-2 text-sm font-bold text-gray-400 mb-2">
              <button onClick={handleGoBack} className="hover:text-primary transition-colors flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]">home</span> Drive
              </button>
              <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              <span className="text-gray-900 dark:text-white uppercase tracking-wider">{currentFolder}</span>
            </div>
          ) : (
            <p className="text-gray-500 dark:text-gray-400 font-medium mb-1">Repositório Central</p>
          )}
          <div className="flex items-center gap-4">
            {currentFolder && (
              <button onClick={handleGoBack} className="size-10 rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 text-gray-400 hover:text-primary transition-all flex items-center justify-center shadow-sm">
                <span className="material-symbols-outlined">arrow_back</span>
              </button>
            )}
            <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">{currentFolder || "Arquivos Corporativos"}</h1>
          </div>
        </div>
        <div className="flex gap-3">
          {!currentFolder && (
            <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 rounded-xl text-sm font-bold hover:bg-gray-50 dark:hover:bg-gray-700 transition-all shadow-sm">
              <span className="material-symbols-outlined text-[20px]">create_new_folder</span> Nova Categoria
            </button>
          )}
          <label className={`flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-hover shadow-lg shadow-primary/20 transition-all cursor-pointer ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}>
            <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" multiple />
            <span className={`material-symbols-outlined text-[20px] ${isUploading ? 'animate-spin' : ''}`}>{isUploading ? 'sync' : 'cloud_upload'}</span>
            {isUploading ? 'Enviando...' : 'Upload'}
          </label>
        </div>
      </div>

      {!currentFolder ? (
        /* FOLDER VIEW */
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-2 text-xs font-black text-gray-400 uppercase tracking-widest px-1">
            <span className="material-symbols-outlined text-[18px]">sort</span> Última modificação
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-6">
            {folders.map(folder => (
              <div key={folder.name} onClick={() => handleFolderClick(folder.name)} className="group relative bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-8 flex flex-col items-center justify-center gap-8 shadow-soft hover:shadow-xl hover:border-primary/30 transition-all text-center aspect-square cursor-pointer">
                <button onClick={(e) => handleDeleteFolder(folder.name, e)} className="absolute top-4 right-4 size-8 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-400 opacity-0 group-hover:opacity-100 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all flex items-center justify-center z-10">
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                </button>
                <div className="relative pointer-events-none">
                  <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-orange-400 group-hover:scale-110 transition-transform duration-300">
                    <path d="M54 48H10V18H21.4142C22.2099 18 22.9732 17.6839 23.5355 17.1213L26.8787 13.7782C27.4411 13.2158 28.2044 12.8997 29.0001 12.8997H54V48Z" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M54 24H10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <rect x="14" y="30" width="36" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.4" />
                    <rect x="14" y="36" width="36" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.4" />
                    <rect x="14" y="42" width="20" height="1.5" rx="0.75" fill="currentColor" fillOpacity="0.4" />
                  </svg>
                  {folder.icon !== 'folder' && (
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 mt-3 text-orange-400/30 group-hover:text-orange-400">
                      <span className="material-symbols-outlined text-[24px]">{folder.icon}</span>
                    </div>
                  )}
                </div>
                <span className="text-sm font-bold text-gray-700 dark:text-gray-300 group-hover:text-primary transition-colors leading-tight pointer-events-none">{folder.name}</span>
              </div>
            ))}
            <button onClick={() => setIsModalOpen(true)} className="group bg-gray-50/50 dark:bg-gray-800/30 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl p-8 flex flex-col items-center justify-center gap-4 hover:border-primary/50 hover:bg-white dark:hover:bg-gray-900 transition-all text-center aspect-square">
              <div className="size-16 rounded-full bg-white dark:bg-gray-800 shadow-sm flex items-center justify-center text-gray-300 group-hover:text-primary transition-colors">
                <span className="material-symbols-outlined text-4xl">add</span>
              </div>
              <span className="text-xs font-black uppercase tracking-widest text-gray-400 group-hover:text-gray-900 transition-colors">Nova Categoria</span>
            </button>
          </div>
        </div>
      ) : (
        /* FILE VIEW */
        <div className="flex flex-col gap-6 animate-in slide-in-from-right-4 duration-300">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-2">
              <button onClick={handleGoBack} className="flex items-center gap-2 px-6 py-3 rounded-2xl font-bold bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-100 dark:border-gray-700 hover:bg-gray-50 transition-all shrink-0">
                <span className="material-symbols-outlined text-[20px]">arrow_back</span> Voltar
              </button>
              {fileTypes.map(type => (
                <button
                  key={type.id}
                  onClick={() => { setActiveType(type.id as any); setActiveSubCategory('Todos'); }}
                  className={`flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all shrink-0 border-2 ${activeType === type.id
                    ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 border-gray-900 dark:border-white shadow-lg'
                    : 'bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400 border-gray-100 dark:border-gray-800 hover:border-gray-200'
                    }`}
                >
                  <span className="material-symbols-outlined text-[20px]">{type.icon}</span>
                  <span className="text-sm">{type.label}</span>
                </button>
              ))}
            </div>
            <div className="bg-white dark:bg-gray-900 p-2 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft flex flex-col xl:flex-row gap-3">
              <div className="relative flex-1 min-w-[300px]">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">search</span>
                <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nome do arquivo..." className="w-full pl-11 pr-4 py-3 bg-transparent text-gray-900 dark:text-white outline-none" />
              </div>
              {dynamicSubCategories.length > 1 && (
                <div className="flex items-center px-2 overflow-x-auto no-scrollbar gap-2 flex-1">
                  <span className="text-[10px] font-black uppercase text-gray-400 whitespace-nowrap ml-2">Subcategoria:</span>
                  {dynamicSubCategories.map(sub => (
                    <button key={sub} onClick={() => setActiveSubCategory(sub)} className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase transition-all border ${activeSubCategory === sub ? 'bg-primary/10 text-primary border-primary/20' : 'bg-gray-50 dark:bg-gray-800 text-gray-500 border-transparent'}`}>{sub}</button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
            <button onClick={handleGoBack} className="group bg-gray-50/50 dark:bg-gray-800/30 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl p-5 flex flex-col items-center justify-center gap-4 hover:border-primary/50 hover:bg-white transition-all text-center h-full min-h-[280px]">
              <div className="size-16 rounded-full bg-white dark:bg-gray-800 shadow-sm flex items-center justify-center text-gray-300 group-hover:text-primary transition-colors"><span className="material-symbols-outlined text-4xl">arrow_upward</span></div>
              <span className="text-xs font-black uppercase tracking-widest text-gray-400 group-hover:text-gray-900">Nível Acima</span>
            </button>
            {filteredFiles.map((file) => {
              const fileInfo = getFileIcon(file.type);
              return (
                <div key={file.id} onClick={() => { const pid = file.parent_id || file.id; setFileToVersion(file); setShowHistory(pid); fetchFileHistory(pid); }} className="group bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col overflow-hidden cursor-pointer">
                  <div className={`relative flex items-center justify-center overflow-hidden border-b border-gray-50 dark:border-gray-800 ${file.type === 'image' ? 'h-52' : 'h-40 bg-gray-50 dark:bg-gray-800'}`}>
                    {file.thumbnail ? <img src={file.thumbnail} alt={file.name} className="w-full h-full object-cover group-hover:scale-110 transition-all duration-700" /> : <div className={`size-16 rounded-2xl flex items-center justify-center ${fileInfo.color} group-hover:scale-110 transition-all`}><span className="material-symbols-outlined text-4xl">{fileInfo.icon}</span></div>}

                    <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                      {file.approval_status === 'pending' && <span className="px-2 py-1 bg-amber-500 text-white text-[9px] font-black rounded-lg shadow-lg flex items-center gap-1 uppercase"><span className="material-symbols-outlined text-[12px]">schedule</span> Aguardando</span>}
                      {file.approval_status === 'rejected' && <span className="px-2 py-1 bg-red-500 text-white text-[9px] font-black rounded-lg shadow-lg flex items-center gap-1 uppercase"><span className="material-symbols-outlined text-[12px]">cancel</span> Rejeitado</span>}
                      {file.version_number && (
                        <span className="px-2 py-0.5 bg-primary/90 text-white text-[11px] font-black rounded-md shadow-xl border border-white/20">
                          V{file.version_number}
                        </span>
                      )}
                    </div>

                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                      <button className="size-10 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center text-gray-700 hover:text-primary transition-colors shadow-lg"><span className="material-symbols-outlined text-[20px]">visibility</span></button>
                      <button onClick={(e) => e.stopPropagation()} className="size-10 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center text-gray-700 hover:text-primary transition-colors shadow-lg"><span className="material-symbols-outlined text-[20px]">share</span></button>
                    </div>
                    {file.subCategory && <span className="absolute top-3 right-3 px-2 py-1 bg-primary text-white text-[9px] font-black uppercase rounded-lg shadow-lg">{file.subCategory}</span>}
                  </div>
                  <div className="p-5 flex flex-col flex-1">
                    <h3 className="font-bold text-gray-900 dark:text-white text-sm line-clamp-2 mb-2 leading-snug">{file.name}</h3>
                    <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 font-medium mb-6">
                      <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">database</span>{file.size}</span>
                    </div>

                    {file.approval_status === 'rejected' && file.feedback && (
                      <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 rounded-xl border border-red-100 dark:border-red-900/30">
                        <p className="text-[10px] font-black text-red-600 dark:text-red-400 uppercase tracking-widest mb-1">Feedback do Gestor:</p>
                        <p className="text-[11px] text-red-700 dark:text-red-300 font-medium italic">"{file.feedback}"</p>
                      </div>
                    )}

                    <div className="mt-auto pt-4 border-t border-gray-50 dark:border-gray-800 flex gap-2">
                      <a href={file.url} download onClick={(e) => e.stopPropagation()} className="flex-1 flex items-center justify-center gap-2 bg-gray-900 dark:bg-white text-white dark:text-gray-900 py-2.5 rounded-xl text-xs font-bold hover:bg-black transition-all shadow-md"><span className="material-symbols-outlined text-[18px]">download</span> Baixar</a>
                      <button onClick={(e) => handleDeleteFile(file, e)} className="size-10 flex items-center justify-center bg-gray-50 dark:bg-gray-800 text-gray-500 hover:text-red-500 rounded-xl transition-colors"><span className="material-symbols-outlined text-[20px]">delete</span></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* PDF PREVIEW MODAL */}
      {previewFile && (
        <div onClick={() => setPreviewFile(null)} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-5xl h-[90vh] bg-white dark:bg-gray-950 rounded-3xl overflow-hidden flex flex-col shadow-2xl animate-in zoom-in-95">
            <div className="px-6 py-4 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="size-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center"><span className="material-symbols-outlined">picture_as_pdf</span></div>
                <div><h3 className="text-sm font-black text-gray-900 dark:text-white truncate max-w-[300px]">{previewFile.name}</h3><p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{previewFile.metadata || 'Documento PDF'}</p></div>
              </div>
              <button onClick={() => setPreviewFile(null)} className="size-10 flex items-center justify-center rounded-xl bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-red-500 hover:text-white transition-all"><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="flex-1 bg-gray-200 dark:bg-gray-900 p-8 overflow-y-auto flex flex-col items-center custom-scrollbar">
              <div className="bg-white dark:bg-white/5 shadow-2xl w-full max-w-[800px] aspect-[1/1.414] rounded-lg border border-gray-300 dark:border-gray-800 flex flex-col p-12">
                <div className="flex justify-between items-start mb-16">
                  <div className="flex items-center gap-3"><div className="size-12 bg-primary rounded-lg flex items-center justify-center text-white"><span className="material-symbols-outlined">bolt</span></div><div><h4 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">Steck</h4><p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Documento Técnico</p></div></div>
                  <div className="text-right"><p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">DATA DE EMISSÃO</p><p className="text-xs font-bold text-gray-900 dark:text-white">{previewFile.date}</p></div>
                </div>
                <div className="space-y-6">
                  <div className="h-8 w-3/4 bg-gray-100 dark:bg-white/10 rounded-md"></div>
                  <div className="h-4 w-full bg-gray-50 dark:bg-white/5 rounded-md"></div>
                  <div className="h-4 w-5/6 bg-gray-50 dark:bg-white/5 rounded-md"></div>
                  <div className="pt-8 grid grid-cols-2 gap-8">
                    <div className="aspect-video bg-gray-50 dark:bg-white/5 rounded-xl border border-dashed border-gray-200 dark:border-white/10 flex items-center justify-center"><span className="material-symbols-outlined text-4xl text-gray-300 dark:text-white/20">architecture</span></div>
                    <div className="aspect-video bg-gray-50 dark:bg-white/5 rounded-xl border border-dashed border-gray-200 dark:border-white/10 flex items-center justify-center"><span className="material-symbols-outlined text-4xl text-gray-300 dark:text-white/20">straighten</span></div>
                  </div>
                </div>
                <div className="mt-auto pt-12 border-t border-gray-100 dark:border-white/10 flex justify-between items-end">
                  <div><p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">REFERÊNCIA</p><p className="text-xs font-black text-gray-900 dark:text-white uppercase">STK-TECH-VERSION</p></div>
                  <span className="text-[10px] font-bold text-gray-300 dark:text-white/20">Versão Digital Original</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NEW CATEGORY MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden transform scale-100 transition-all border border-gray-100 dark:border-gray-800">
            <div className="px-8 py-6 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/50">
              <h3 className="text-xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3"><span className="material-symbols-outlined text-primary">create_new_folder</span> Nova Categoria</h3>
              <button onClick={() => setIsModalOpen(false)} className="size-8 flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"><span className="material-symbols-outlined">close</span></button>
            </div>
            <form onSubmit={handleCreateFolder} className="p-8 flex flex-col gap-8">
              <div className="flex flex-col gap-2">
                <label className="text-[11px] font-black uppercase text-gray-400 tracking-widest">Nome da Categoria</label>
                <input autoFocus type="text" value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} placeholder="Ex: Campanhas 2024..." className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-primary/20 outline-none" required />
              </div>
              <div className="flex flex-col gap-4">
                <label className="text-[11px] font-black uppercase text-gray-400 tracking-widest">Ícone</label>
                <div className="grid grid-cols-5 gap-3 max-h-[200px] overflow-y-auto p-1 custom-scrollbar">
                  {availableIcons.map(icon => (
                    <button key={icon} type="button" onClick={() => setSelectedIcon(icon)} className={`aspect-square rounded-xl border flex items-center justify-center transition-all ${selectedIcon === icon ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20' : 'bg-white dark:bg-gray-800 border-gray-100 dark:border-gray-700 text-gray-400 hover:text-primary'}`}><span className="material-symbols-outlined">{icon}</span></button>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3 text-sm font-bold text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 rounded-xl transition-all">Cancelar</button>
                <button type="submit" className="flex-1 py-3 text-sm font-bold text-white bg-primary hover:bg-primary-hover rounded-xl shadow-lg shadow-primary/20 transition-all">Criar Categoria</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VERSION HISTORY MODAL */}
      {showHistory && (
        <div onClick={() => { setShowHistory(null); setFileToVersion(null); }} className="fixed inset-0 z-[110] flex items-center justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xl h-full bg-white dark:bg-gray-900 shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
            <div className="px-8 py-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="size-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center"><span className="material-symbols-outlined text-3xl">history</span></div>
                <div><h3 className="text-lg font-black text-gray-900 dark:text-white leading-tight">Histórico de Versões</h3><p className="text-xs text-gray-500 dark:text-gray-400 font-medium">{fileHistory[0]?.name}</p></div>
              </div>
              <button onClick={() => { setShowHistory(null); setFileToVersion(null); }} className="size-10 flex items-center justify-center rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 transition-all"><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="p-8 pb-4">
              <label className={`w-full flex items-center justify-center gap-3 py-4 bg-primary text-white rounded-2xl font-black shadow-lg shadow-primary/20 hover:bg-primary-hover hover:-translate-y-1 transition-all cursor-pointer ${isUploadingVersion ? 'opacity-50 pointer-events-none' : ''}`}>
                <input type="file" onChange={handleUploadNewVersion} className="hidden" disabled={isUploadingVersion} />
                <span className={`material-symbols-outlined ${isUploadingVersion ? 'animate-spin' : ''}`}>{isUploadingVersion ? 'sync' : 'cloud_upload'}</span>
                {isUploadingVersion ? 'Enviando...' : 'Subir Nova Versão'}
              </label>
            </div>
            <div className="flex-1 overflow-y-auto px-8 py-4 custom-scrollbar">
              <div className="flex flex-col gap-4">
                {fileHistory.map((version) => (
                  <div key={version.id} className={`relative p-5 rounded-2xl border transition-all flex flex-col gap-4 ${version.is_latest ? 'bg-primary/5 border-primary/20 ring-4 ring-primary/5' : 'bg-white dark:bg-gray-800/50 border-gray-100 dark:border-gray-800'}`}>
                    <div className="flex items-center gap-5">
                      {version.is_latest && <span className="absolute -top-2.5 right-4 px-2.5 py-1 bg-primary text-white text-[9px] font-black uppercase tracking-widest rounded-full shadow-lg">Versão Atual</span>}
                      <div className={`size-14 rounded-2xl flex items-center justify-center ${getFileIcon(version.type).color}`}>
                        {version.thumbnail && version.type === 'image' ? <img src={version.thumbnail} alt="" className="w-full h-full object-cover rounded-2xl" /> : <span className="material-symbols-outlined text-2xl">{getFileIcon(version.type).icon}</span>}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1"><span className="text-sm font-black text-gray-900 dark:text-white">v{version.version_number}</span><span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">• {version.date}</span></div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 font-medium truncate mb-2">{version.name}</p>
                        <div className="flex items-center gap-4">
                          <span className="text-[10px] font-bold text-gray-400 bg-gray-50 dark:bg-gray-800 px-2 py-0.5 rounded-md uppercase">{version.size}</span>
                          {version.approval_status === 'pending' && <span className="text-[9px] font-black text-amber-600 dark:text-amber-400 uppercase tracking-widest">Aguardando Aprovação</span>}
                          {version.approval_status === 'approved' && <span className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Aprovado</span>}
                          {version.approval_status === 'rejected' && <span className="text-[9px] font-black text-red-600 dark:text-red-400 uppercase tracking-widest">Rejeitado</span>}
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <a href={version.url} download className="size-10 flex items-center justify-center rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 hover:scale-110 transition-transform shadow-md"><span className="material-symbols-outlined text-[20px]">download</span></a>
                        {!version.is_latest && <button onClick={(e) => handleDeleteFile(version, e)} className="size-10 flex items-center justify-center rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-400 hover:text-red-500 rounded-xl transition-all"><span className="material-symbols-outlined text-[18px]">delete</span></button>}
                      </div>
                    </div>

                    {/* Pending Actions for Admins */}
                    {version.approval_status === 'pending' && (
                      <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex gap-2">
                        <button onClick={() => setRejectionFeedback({ fileId: version.id, text: '' })} className="flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border border-red-100 dark:border-red-900/10 hover:bg-red-500 hover:text-white transition-all">Rejeitar</button>
                        <button onClick={() => handleApprove(version)} className="flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/10 hover:bg-emerald-500 hover:text-white transition-all">Aprovar Material</button>
                      </div>
                    )}

                    {/* Rejected Info & Deletion Info */}
                    {version.approval_status === 'rejected' && version.feedback && (
                      <div className="p-4 bg-red-50 dark:bg-red-900/10 rounded-2xl border border-red-100 dark:border-red-900/5">
                        <p className="text-[10px] font-black text-red-600 dark:text-red-400 uppercase tracking-widest mb-1">Feedback de Rejeição:</p>
                        <p className="text-xs text-gray-600 dark:text-gray-300 font-medium italic">"{version.feedback}"</p>
                      </div>
                    )}

                    {version.scheduled_deletion_date && !version.is_latest && (
                      <div className="p-3 bg-amber-50 dark:bg-amber-900/10 rounded-xl border border-amber-100 dark:border-amber-900/5 flex items-center gap-2">
                        <span className="material-symbols-outlined text-amber-500 text-lg">warning</span>
                        <p className="text-[10px] text-amber-700 dark:text-amber-400 font-bold leading-tight">Esta versão será excluída automaticamente em {version.scheduled_deletion_date}, pois outra versão foi aprovada como atual.</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="p-8 border-t border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/20">
              <p className="text-xs text-gray-400 text-center font-medium leading-relaxed">O sistema de aprovação garante a qualidade do material. Materiais pendentes ou rejeitados não aparecem em destaque no Drive principal.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Drive;
