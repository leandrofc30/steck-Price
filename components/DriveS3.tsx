import React, { useState, useEffect, useMemo, useRef } from 'react';
import { supabase } from '../services/supabase';
import { createS3Client, uploadToS3, listFromS3, deleteFromS3, getS3SignedUrl, S3Config } from '../services/s3';
import { useWorkspace } from '../contexts/WorkspaceContext';

// Interfaces
interface DriveFile {
    name: string;
    id: string;
    metadata: { size: number; mimetype: string };
    lastModified: string;
    type: 'image' | 'pdf' | 'xlsx' | 'doc' | 'video' | 'other';
    url?: string; // Para preview se possível
}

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

export function DriveS3() {
    const { currentWorkspace } = useWorkspace();
    const [loading, setLoading] = useState(true);
    const [files, setFiles] = useState<DriveFile[]>([]);
    const [folders, setFolders] = useState<Folder[]>([]);
    const [currentPath, setCurrentPath] = useState<string[]>([]);
    
    // S3 State
    const [s3Client, setS3Client] = useState<any>(null);
    const [s3Config, setS3Config] = useState<S3Config | null>(null);
    const [uploading, setUploading] = useState(false);

    // UI State (from original)
    const [search, setSearch] = useState('');
    const [activeType, setActiveType] = useState<'all' | DriveFile['type']>('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newFolderName, setNewFolderName] = useState('');
    const [selectedIcon, setSelectedIcon] = useState('folder'); // Ícone padrão para novas pastas S3
    const [toast, setToast] = useState<Toast | null>(null);
    const [confirmData, setConfirmData] = useState<ConfirmData | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Available Icons for Modal (Visual only, since S3 folders don't store metadata easily without DB)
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

    const showToast = (message: string, type: 'success' | 'error' = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3500);
    };

    // 1. Inicialização S3
    useEffect(() => {
        const initS3 = async () => {
            const { data: config, error } = await supabase.rpc('get_s3_storage_config');
            
            if (config && !error && config.storage_s3_endpoint) {
                const s3Params: S3Config = {
                    endpoint: config.storage_s3_endpoint,
                    region: config.storage_s3_region || 'us-east-1',
                    bucket: config.storage_s3_bucket,
                    accessKeyId: config.storage_s3_access_key,
                    secretAccessKey: config.storage_s3_secret_key,
                    basePath: config.storage_s3_base_path
                };
                console.log('S3 Config Loaded:', { ...s3Params, secretAccessKey: '***' });
                setS3Config(s3Params);
                setS3Client(createS3Client(s3Params));
            } else {
                console.error("Configuração S3 não encontrada ou incompleta.");
                setLoading(false);
            }
        };
        initS3();
    }, []);

    // 2. Fetch Files
    useEffect(() => {
        if (s3Client && s3Config) {
            fetchFiles();
        }
    }, [s3Client, currentPath, currentWorkspace?.id]);

    const getFullPath = (fileName: string = '') => {
        const base = s3Config?.basePath ? `${s3Config.basePath}/` : '';
        const workspacePrefix = currentWorkspace?.id ? `${currentWorkspace.id}/` : '';
        const pathParts = [...currentPath];
        if (fileName) pathParts.push(fileName);
        return `${base}${workspacePrefix}${pathParts.join('/')}`.replace(/\/+/g, '/');
    };

    const getFileType = (fileName: string): DriveFile['type'] => {
        const ext = fileName.split('.').pop()?.toLowerCase();
        if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext || '')) return 'image';
        if (ext === 'pdf') return 'pdf';
        if (['xlsx', 'xls', 'csv'].includes(ext || '')) return 'xlsx';
        if (['doc', 'docx'].includes(ext || '')) return 'doc';
        if (['mp4', 'mov', 'avi'].includes(ext || '')) return 'video';
        return 'other';
    };

    const fetchFiles = async () => {
        setLoading(true);
        try {
            const prefix = getFullPath();
            const fullPrefix = prefix ? (prefix.endsWith('/') ? prefix : prefix + '/') : '';

            const data = await listFromS3(s3Client, s3Config!.bucket, fullPrefix);

            // Processa Pastas
            const foundFolders: Folder[] = (data.CommonPrefixes || []).map(cp => {
                const parts = cp.Prefix?.split('/') || [];
                // Pega o nome da pasta (penúltimo item, pois termina com /)
                const name = parts[parts.length - 2];
                return { name, icon: 'folder' }; // Ícone padrão
            });

            // Processa Arquivos
            const foundFiles: DriveFile[] = (data.Contents || [])
                .filter(item => item.Key !== fullPrefix && !item.Key?.endsWith('/'))
                .map(item => {
                    const name = item.Key?.replace(fullPrefix, '') || '';
                    return {
                        name: name,
                        id: item.ETag || item.Key || '',
                        lastModified: item.LastModified?.toISOString() || '',
                        metadata: {
                            size: item.Size || 0,
                            mimetype: 'application/octet-stream'
                        },
                        type: getFileType(name)
                    };
                });

            setFolders(foundFolders);
            setFiles(foundFiles);
        } catch (err) {
            console.error(err);
            showToast('Erro ao carregar arquivos', 'error');
        } finally {
            setLoading(false);
        }
    };

    // Filter Logic
    const filteredFiles = useMemo(() => {
        return files.filter(file => {
            const matchSearch = file.name.toLowerCase().includes(search.toLowerCase());
            const matchType = activeType === 'all' || file.type === activeType;
            return matchSearch && matchType;
        });
    }, [files, search, activeType]);

    // Actions
    const handleCreateFolder = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newFolderName.trim() || !s3Client || !s3Config) return;

        try {
            const prefix = getFullPath();
            const dir = prefix ? (prefix.endsWith('/') ? prefix : prefix + '/') : '';
            const folderPath = `${dir}${newFolderName.trim()}/.placeholder`;
            
            const blob = new Blob([''], { type: 'text/plain' });
            await uploadToS3(s3Client, s3Config.bucket, folderPath, blob);
            
            showToast(`Pasta "${newFolderName}" criada`);
            setNewFolderName('');
            setIsModalOpen(false);
            fetchFiles();
        } catch (err) {
            console.error(err);
            showToast('Erro ao criar pasta', 'error');
        }
    };

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const fileList = e.target.files;
        if (!fileList || fileList.length === 0 || !s3Client || !s3Config) return;

        setUploading(true);
        try {
            const prefix = getFullPath();
            const dir = prefix ? (prefix.endsWith('/') ? prefix : prefix + '/') : '';
            
            for (let i = 0; i < fileList.length; i++) {
                const file = fileList[i];
                const fullPath = dir + file.name;
                await uploadToS3(s3Client, s3Config.bucket, fullPath, file);
            }

            showToast(`${fileList.length} arquivo(s) enviado(s)`);
            fetchFiles();
        } catch (err) {
            console.error(err);
            showToast('Erro no upload', 'error');
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleDownload = async (fileName: string) => {
        if (!s3Client || !s3Config) return;
        const prefix = getFullPath();
        const dir = prefix ? (prefix.endsWith('/') ? prefix : prefix + '/') : '';
        const fullPath = dir + fileName;
        
        const url = await getS3SignedUrl(s3Client, s3Config.bucket, fullPath);
        window.open(url, '_blank');
    };

    const handleDeleteFile = async (fileName: string, e: React.MouseEvent) => {
        e.stopPropagation();
        setConfirmData({
            title: 'Excluir Arquivo',
            message: `Tem certeza que deseja excluir "${fileName}"?`,
            confirmText: 'Excluir',
            isDestructive: true,
            onConfirm: async () => {
                if (!s3Client || !s3Config) return;
                try {
                    const prefix = getFullPath();
                    const dir = prefix ? (prefix.endsWith('/') ? prefix : prefix + '/') : '';
                    await deleteFromS3(s3Client, s3Config.bucket, dir + fileName);
                    showToast('Arquivo excluído');
                    fetchFiles();
                } catch (err) {
                    showToast('Erro ao excluir', 'error');
                } finally {
                    setConfirmData(null);
                }
            }
        });
    };

    const handleDeleteFolder = async (folderName: string, e: React.MouseEvent) => {
        e.stopPropagation();
        setConfirmData({
            title: 'Excluir Pasta',
            message: `Para excluir a pasta "${folderName}" no S3, você deve excluir todos os arquivos dentro dela primeiro. O S3 remove pastas vazias automaticamente.`,
            confirmText: 'Entendi',
            isDestructive: false,
            onConfirm: () => setConfirmData(null)
        });
    };

    const formatFileSize = (bytes: number) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const getFileIconInfo = (type: DriveFile['type']) => {
        switch (type) {
          case 'pdf': return { icon: 'picture_as_pdf', color: 'text-red-500 bg-red-50 dark:bg-red-900/20' };
          case 'xlsx': return { icon: 'table_view', color: 'text-green-600 bg-green-50 dark:bg-green-900/20' };
          case 'image': return { icon: 'image', color: 'text-blue-500 bg-blue-50 dark:bg-blue-900/20' };
          case 'doc': return { icon: 'description', color: 'text-blue-700 bg-blue-50 dark:bg-blue-900/20' };
          case 'video': return { icon: 'movie', color: 'text-purple-500 bg-purple-50 dark:bg-purple-900/20' };
          default: return { icon: 'draft', color: 'text-gray-500 bg-gray-50 dark:bg-gray-900/20' };
        }
    };

    // Render Loading
    if (loading && !s3Client) {
        return (
            <div className="flex flex-col gap-8 animate-pulse pb-10 p-6">
                <div className="h-10 w-64 bg-gray-200 dark:bg-gray-800 rounded-xl"></div>
                <div className="grid grid-cols-4 gap-6">
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} className="aspect-square bg-gray-100 dark:bg-gray-800/50 rounded-2xl"></div>
                    ))}
                </div>
            </div>
        );
    }

    const currentFolderName = currentPath.length > 0 ? currentPath[currentPath.length - 1] : null;

    return (
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10 p-6">
            {/* Toast */}
            {toast && (
                <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[200] animate-in slide-in-from-bottom-4 duration-300">
                    <div className={`px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 backdrop-blur-xl border ${toast.type === 'success' ? 'bg-emerald-500/90 text-white border-emerald-400/20' : 'bg-red-500/90 text-white border-red-400/20'}`}>
                        <span className="material-symbols-outlined text-[20px]">{toast.type === 'success' ? 'check_circle' : 'error'}</span>
                        <span className="text-sm font-bold tracking-tight">{toast.message}</span>
                    </div>
                </div>
            )}

            {/* Confirm Modal */}
            {confirmData && (
                <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 border border-gray-100 dark:border-gray-800">
                        <div className="p-8 flex flex-col items-center text-center">
                            <div className={`size-16 rounded-2xl flex items-center justify-center mb-6 ${confirmData.isDestructive ? 'bg-red-50 text-red-500 dark:bg-red-900/20' : 'bg-primary/10 text-primary'}`}>
                                <span className="material-symbols-outlined text-3xl">{confirmData.isDestructive ? 'report' : 'help'}</span>
                            </div>
                            <h3 className="text-xl font-black text-gray-900 dark:text-white mb-2 leading-tight">{confirmData.title}</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium leading-relaxed mb-8">{confirmData.message}</p>
                            <div className="flex gap-3 w-full">
                                <button onClick={() => setConfirmData(null)} className="flex-1 py-3.5 rounded-2xl text-sm font-bold text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 transition-all">{confirmData.cancelText || 'Cancelar'}</button>
                                <button onClick={confirmData.onConfirm} className={`flex-1 py-3.5 rounded-2xl text-sm font-bold text-white shadow-lg transition-all ${confirmData.isDestructive ? 'bg-red-500 hover:bg-red-600 shadow-red-500/20' : 'bg-primary hover:bg-primary-hover shadow-primary/20'}`}>{confirmData.confirmText || 'Confirmar'}</button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="flex flex-col gap-1">
                    {currentPath.length > 0 ? (
                        <div className="flex items-center gap-2 text-sm font-bold text-gray-400 mb-2">
                            <button onClick={() => setCurrentPath([])} className="hover:text-primary transition-colors flex items-center gap-1">
                                <span className="material-symbols-outlined text-[16px]">home</span> Drive
                            </button>
                            {currentPath.slice(0, -1).map((p, i) => (
                                <React.Fragment key={i}>
                                    <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                                    <span onClick={() => setCurrentPath(currentPath.slice(0, i + 1))} className="cursor-pointer hover:text-primary transition-colors">{p}</span>
                                </React.Fragment>
                            ))}
                            <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                            <span className="text-gray-900 dark:text-white uppercase tracking-wider">{currentFolderName}</span>
                        </div>
                    ) : (
                        <p className="text-gray-500 dark:text-gray-400 font-medium mb-1">Repositório Central</p>
                    )}
                    <div className="flex items-center gap-4">
                        {currentPath.length > 0 && (
                            <button onClick={() => setCurrentPath(currentPath.slice(0, -1))} className="size-10 rounded-xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 text-gray-400 hover:text-primary transition-all flex items-center justify-center shadow-sm">
                                <span className="material-symbols-outlined">arrow_back</span>
                            </button>
                        )}
                        <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">{currentFolderName || "Arquivos Corporativos"}</h1>
                    </div>
                </div>
                <div className="flex gap-3">
                    <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 rounded-xl text-sm font-bold hover:bg-gray-50 dark:hover:bg-gray-700 transition-all shadow-sm">
                        <span className="material-symbols-outlined text-[20px]">create_new_folder</span> Nova Pasta
                    </button>
                    <label className={`flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-hover shadow-lg shadow-primary/20 transition-all cursor-pointer ${uploading ? 'opacity-50 pointer-events-none' : ''}`}>
                        <input type="file" ref={fileInputRef} onChange={handleUpload} className="hidden" multiple />
                        <span className={`material-symbols-outlined text-[20px] ${uploading ? 'animate-spin' : ''}`}>{uploading ? 'sync' : 'cloud_upload'}</span>
                        {uploading ? 'Enviando...' : 'Upload'}
                    </label>
                </div>
            </div>

            {/* Folder View (Main List) */}
            <div className="flex flex-col gap-6">
                {/* Folders Grid */}
                {folders.length > 0 && (
                    <>
                        <div className="flex items-center gap-2 text-xs font-black text-gray-400 uppercase tracking-widest px-1">
                            <span className="material-symbols-outlined text-[18px]">folder</span> Pastas
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-6">
                            {folders.map(folder => (
                                <div key={folder.name} onClick={() => setCurrentPath([...currentPath, folder.name])} className="group relative bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-8 flex flex-col items-center justify-center gap-8 shadow-soft hover:shadow-xl hover:border-primary/30 transition-all text-center aspect-square cursor-pointer">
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
                                    </div>
                                    <span className="text-sm font-bold text-gray-700 dark:text-gray-300 group-hover:text-primary transition-colors leading-tight pointer-events-none">{folder.name}</span>
                                </div>
                            ))}
                            {/* Card Nova Pasta (atalho) */}
                            <button onClick={() => setIsModalOpen(true)} className="group bg-gray-50/50 dark:bg-gray-800/30 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl p-8 flex flex-col items-center justify-center gap-4 hover:border-primary/50 hover:bg-white dark:hover:bg-gray-900 transition-all text-center aspect-square">
                                <div className="size-16 rounded-full bg-white dark:bg-gray-800 shadow-sm flex items-center justify-center text-gray-300 group-hover:text-primary transition-colors">
                                    <span className="material-symbols-outlined text-4xl">add</span>
                                </div>
                                <span className="text-xs font-black uppercase tracking-widest text-gray-400 group-hover:text-gray-900 transition-colors">Nova Pasta</span>
                            </button>
                        </div>
                    </>
                )}

                {/* Files Grid */}
                {files.length > 0 && (
                    <div className="flex flex-col gap-6 animate-in slide-in-from-right-4 duration-300">
                        {/* Filters */}
                        <div className="flex flex-col gap-4">
                            <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-2">
                                {fileTypes.map(type => (
                                    <button
                                        key={type.id}
                                        onClick={() => setActiveType(type.id as any)}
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
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
                            {filteredFiles.map((file) => {
                                const fileInfo = getFileIconInfo(file.type);
                                return (
                                    <div key={file.id} className="group bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col overflow-hidden cursor-pointer">
                                        <div className={`relative flex items-center justify-center overflow-hidden border-b border-gray-50 dark:border-gray-800 h-40 bg-gray-50 dark:bg-gray-800`}>
                                            <div className={`size-16 rounded-2xl flex items-center justify-center ${fileInfo.color} group-hover:scale-110 transition-all`}>
                                                <span className="material-symbols-outlined text-4xl">{fileInfo.icon}</span>
                                            </div>
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                                                <button onClick={() => handleDownload(file.name)} className="size-10 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center text-gray-700 hover:text-primary transition-colors shadow-lg">
                                                    <span className="material-symbols-outlined text-[20px]">download</span>
                                                </button>
                                            </div>
                                        </div>
                                        <div className="p-5 flex flex-col flex-1">
                                            <h3 className="font-bold text-gray-900 dark:text-white text-sm line-clamp-2 mb-2 leading-snug">{file.name}</h3>
                                            <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 font-medium mb-6">
                                                <span className="flex items-center gap-1"><span className="material-symbols-outlined text-[16px]">database</span>{formatFileSize(file.metadata.size)}</span>
                                            </div>
                                            <div className="mt-auto pt-4 border-t border-gray-50 dark:border-gray-800 flex gap-2">
                                                <button onClick={(e) => handleDeleteFile(file.name, e)} className="w-full py-2 flex items-center justify-center gap-2 bg-gray-50 dark:bg-gray-800 text-gray-500 hover:text-red-500 rounded-xl transition-colors text-xs font-bold">
                                                    <span className="material-symbols-outlined text-[18px]">delete</span> Excluir
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
                
                {files.length === 0 && folders.length === 0 && !loading && (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400 dark:text-gray-500 min-h-[300px]">
                         <button onClick={() => setIsModalOpen(true)} className="group bg-gray-50/50 dark:bg-gray-800/30 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl p-8 flex flex-col items-center justify-center gap-4 hover:border-primary/50 hover:bg-white dark:hover:bg-gray-900 transition-all text-center aspect-square mb-4">
                            <div className="size-16 rounded-full bg-white dark:bg-gray-800 shadow-sm flex items-center justify-center text-gray-300 group-hover:text-primary transition-colors">
                                <span className="material-symbols-outlined text-4xl">add</span>
                            </div>
                        </button>
                        <p className="font-medium">Esta pasta está vazia</p>
                        <p className="text-sm opacity-60">Crie uma categoria ou faça upload de arquivos.</p>
                    </div>
                )}
            </div>

            {/* Modal Nova Pasta */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
                    <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden transform scale-100 transition-all border border-gray-100 dark:border-gray-800">
                        <div className="px-8 py-6 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center bg-gray-50/50 dark:bg-gray-800/50">
                            <h3 className="text-xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3"><span className="material-symbols-outlined text-primary">create_new_folder</span> Nova Pasta</h3>
                            <button onClick={() => setIsModalOpen(false)} className="size-8 flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"><span className="material-symbols-outlined">close</span></button>
                        </div>
                        <form onSubmit={handleCreateFolder} className="p-8 flex flex-col gap-8">
                            <div className="flex flex-col gap-2">
                                <label className="text-[11px] font-black uppercase text-gray-400 tracking-widest">Nome da Pasta</label>
                                <input autoFocus type="text" value={newFolderName} onChange={(e) => setNewFolderName(e.target.value)} placeholder="Ex: Financeiro..." className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-bold text-gray-900 dark:text-white focus:ring-2 focus:ring-primary/20 outline-none" required />
                            </div>
                            
                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3 text-sm font-bold text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 rounded-xl transition-all">Cancelar</button>
                                <button type="submit" className="flex-1 py-3 text-sm font-bold text-white bg-primary hover:bg-primary-hover rounded-xl shadow-lg shadow-primary/20 transition-all">Criar Pasta</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
