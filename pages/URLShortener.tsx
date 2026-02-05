import React, { useState, useEffect } from 'react';
import { supabase } from '../services/supabase';

interface ShortURL {
    id: string;
    short_code: string;
    original_url: string;
    title?: string;
    clicks: number;
    created_at: string;
    created_by: string;
    expires_at?: string;
    is_active: boolean;
}

const URLShortener: React.FC = () => {
    const [urls, setUrls] = useState<ShortURL[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    // Form states
    const [originalUrl, setOriginalUrl] = useState('');
    const [customCode, setCustomCode] = useState('');
    const [title, setTitle] = useState('');
    const [expiresAt, setExpiresAt] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [copiedId, setCopiedId] = useState<string | null>(null);

    useEffect(() => {
        loadURLs();
    }, []);

    const loadURLs = async () => {
        try {
            setIsLoading(true);
            const { data, error } = await supabase
                .from('short_urls')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setUrls(data || []);
        } catch (error) {
            console.error('Erro ao carregar URLs:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const generateShortCode = () => {
        const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let code = '';
        for (let i = 0; i < 6; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    };

    const handleCreateURL = async () => {
        if (!originalUrl) {
            alert('Por favor, insira uma URL válida');
            return;
        }

        try {
            setIsCreating(true);
            const shortCode = customCode || generateShortCode();

            // Verificar se o código já existe
            const { data: existing, error: checkError } = await supabase
                .from('short_urls')
                .select('short_code')
                .eq('short_code', shortCode)
                .maybeSingle();

            if (checkError && checkError.code !== 'PGRST116') {
                console.error('Erro ao verificar código:', checkError);
                throw new Error(`Erro ao verificar código: ${checkError.message}`);
            }

            if (existing) {
                alert('Este código já está em uso. Tente outro.');
                setIsCreating(false);
                return;
            }

            const { data: userData, error: userError } = await supabase.auth.getUser();

            if (userError) {
                console.error('Erro ao obter usuário:', userError);
            }

            const insertData = {
                short_code: shortCode,
                original_url: originalUrl,
                title: title || null,
                expires_at: expiresAt || null,
                created_by: userData?.user?.id || null,
                clicks: 0,
                is_active: true
            };

            console.log('Inserindo dados:', insertData);

            const { error } = await supabase
                .from('short_urls')
                .insert(insertData);

            if (error) {
                console.error('Erro detalhado:', error);
                throw error;
            }

            // Reset form
            setOriginalUrl('');
            setCustomCode('');
            setTitle('');
            setExpiresAt('');
            setShowCreateModal(false);

            // Reload URLs
            await loadURLs();

            alert('URL encurtada criada com sucesso!');
        } catch (error: any) {
            console.error('Erro ao criar URL:', error);

            let errorMessage = 'Erro ao criar URL encurtada';

            if (error.code === '42P01') {
                errorMessage = 'Tabela não encontrada. Execute a migração SQL primeiro.';
            } else if (error.code === '23505') {
                errorMessage = 'Este código já está em uso.';
            } else if (error.message) {
                errorMessage = `Erro: ${error.message}`;
            }

            alert(errorMessage);
        } finally {
            setIsCreating(false);
        }
    };

    const handleToggleActive = async (id: string, currentStatus: boolean) => {
        try {
            const { error } = await supabase
                .from('short_urls')
                .update({ is_active: !currentStatus })
                .eq('id', id);

            if (error) throw error;
            await loadURLs();
        } catch (error) {
            console.error('Erro ao atualizar status:', error);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Tem certeza que deseja excluir esta URL?')) return;

        try {
            const { error } = await supabase
                .from('short_urls')
                .delete()
                .eq('id', id);

            if (error) throw error;
            await loadURLs();
        } catch (error) {
            console.error('Erro ao excluir URL:', error);
        }
    };

    const copyToClipboard = (shortCode: string, id: string) => {
        const shortUrl = `${window.location.origin}/s/${shortCode}`;
        navigator.clipboard.writeText(shortUrl);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    const filteredUrls = urls.filter(url =>
        url.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        url.short_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        url.original_url.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1">
                    <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">
                        Encurtador de URL
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 font-medium">
                        Crie e gerencie links curtos personalizados
                    </p>
                </div>
                <button
                    onClick={() => setShowCreateModal(true)}
                    className="px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-hover shadow-lg shadow-primary/20 transition-all flex items-center gap-2"
                >
                    <span className="material-symbols-outlined">add_link</span>
                    Nova URL Curta
                </button>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft">
                    <div className="flex items-center gap-4">
                        <div className="size-12 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-500 flex items-center justify-center">
                            <span className="material-symbols-outlined">link</span>
                        </div>
                        <div>
                            <p className="text-2xl font-black text-gray-900 dark:text-white">{urls.length}</p>
                            <p className="text-xs text-gray-500 font-medium">Total de URLs</p>
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft">
                    <div className="flex items-center gap-4">
                        <div className="size-12 rounded-xl bg-green-50 dark:bg-green-900/20 text-green-500 flex items-center justify-center">
                            <span className="material-symbols-outlined">check_circle</span>
                        </div>
                        <div>
                            <p className="text-2xl font-black text-gray-900 dark:text-white">
                                {urls.filter(u => u.is_active).length}
                            </p>
                            <p className="text-xs text-gray-500 font-medium">URLs Ativas</p>
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft">
                    <div className="flex items-center gap-4">
                        <div className="size-12 rounded-xl bg-purple-50 dark:bg-purple-900/20 text-purple-500 flex items-center justify-center">
                            <span className="material-symbols-outlined">ads_click</span>
                        </div>
                        <div>
                            <p className="text-2xl font-black text-gray-900 dark:text-white">
                                {urls.reduce((sum, url) => sum + url.clicks, 0)}
                            </p>
                            <p className="text-xs text-gray-500 font-medium">Total de Cliques</p>
                        </div>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft">
                    <div className="flex items-center gap-4">
                        <div className="size-12 rounded-xl bg-orange-50 dark:bg-orange-900/20 text-orange-500 flex items-center justify-center">
                            <span className="material-symbols-outlined">schedule</span>
                        </div>
                        <div>
                            <p className="text-2xl font-black text-gray-900 dark:text-white">
                                {urls.filter(u => u.expires_at).length}
                            </p>
                            <p className="text-xs text-gray-500 font-medium">Com Expiração</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Search Bar */}
            <div className="relative">
                <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                    search
                </span>
                <input
                    type="text"
                    placeholder="Buscar por título, código ou URL..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-primary"
                />
            </div>

            {/* URLs Table */}
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft overflow-hidden">
                {isLoading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="animate-spin size-8 border-4 border-primary border-t-transparent rounded-full"></div>
                    </div>
                ) : filteredUrls.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <div className="size-16 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-400 flex items-center justify-center mb-4">
                            <span className="material-symbols-outlined text-3xl">link_off</span>
                        </div>
                        <p className="text-gray-500 dark:text-gray-400">
                            {searchTerm ? 'Nenhuma URL encontrada' : 'Nenhuma URL criada ainda'}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800">
                                <tr>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                                        Título / URL Original
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                                        URL Curta
                                    </th>
                                    <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">
                                        Cliques
                                    </th>
                                    <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">
                                        Status
                                    </th>
                                    <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">
                                        Criado em
                                    </th>
                                    <th className="px-6 py-4 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">
                                        Ações
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {filteredUrls.map((url) => (
                                    <tr key={url.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col gap-1">
                                                {url.title && (
                                                    <p className="font-bold text-gray-900 dark:text-white text-sm">
                                                        {url.title}
                                                    </p>
                                                )}
                                                <a
                                                    href={url.original_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-xs text-gray-500 hover:text-primary truncate max-w-md block"
                                                >
                                                    {url.original_url}
                                                </a>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <code className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-lg text-sm font-mono text-primary">
                                                    /s/{url.short_code}
                                                </code>
                                                <button
                                                    onClick={() => copyToClipboard(url.short_code, url.id)}
                                                    className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                                                    title="Copiar URL"
                                                >
                                                    <span className="material-symbols-outlined text-[18px] text-gray-400">
                                                        {copiedId === url.id ? 'check' : 'content_copy'}
                                                    </span>
                                                </button>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className="inline-flex items-center gap-1 px-3 py-1 bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 rounded-full text-sm font-bold">
                                                <span className="material-symbols-outlined text-[16px]">ads_click</span>
                                                {url.clicks}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <button
                                                onClick={() => handleToggleActive(url.id, url.is_active)}
                                                className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider transition-colors ${url.is_active
                                                    ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400'
                                                    : 'bg-gray-100 dark:bg-gray-800 text-gray-500'
                                                    }`}
                                            >
                                                {url.is_active ? 'Ativa' : 'Inativa'}
                                            </button>
                                        </td>
                                        <td className="px-6 py-4 text-center text-sm text-gray-500">
                                            {new Date(url.created_at).toLocaleDateString('pt-BR')}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center justify-center gap-2">
                                                <button
                                                    onClick={() => handleDelete(url.id)}
                                                    className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 rounded-lg transition-colors"
                                                    title="Excluir"
                                                >
                                                    <span className="material-symbols-outlined text-[20px]">delete</span>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Create Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        <div className="p-6 border-b border-gray-100 dark:border-gray-800">
                            <div className="flex items-center justify-between">
                                <h2 className="text-2xl font-black text-gray-900 dark:text-white">
                                    Criar URL Curta
                                </h2>
                                <button
                                    onClick={() => setShowCreateModal(false)}
                                    className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                                >
                                    <span className="material-symbols-outlined">close</span>
                                </button>
                            </div>
                        </div>

                        <div className="p-6 space-y-6">
                            {/* Original URL */}
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                                    URL Original *
                                </label>
                                <input
                                    type="url"
                                    value={originalUrl}
                                    onChange={(e) => setOriginalUrl(e.target.value)}
                                    placeholder="https://exemplo.com/pagina-muito-longa"
                                    className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-primary"
                                />
                            </div>

                            {/* Title */}
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                                    Título (Opcional)
                                </label>
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="Ex: Campanha Black Friday 2026"
                                    className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-primary"
                                />
                            </div>

                            {/* Custom Code */}
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                                    Código Personalizado (Opcional)
                                </label>
                                <div className="flex items-center gap-2">
                                    <span className="text-gray-500 dark:text-gray-400 font-mono text-sm">
                                        {window.location.origin}/s/
                                    </span>
                                    <input
                                        type="text"
                                        value={customCode}
                                        onChange={(e) => setCustomCode(e.target.value.replace(/[^a-zA-Z0-9-_]/g, ''))}
                                        placeholder="codigo-personalizado"
                                        className="flex-1 p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-primary font-mono"
                                    />
                                </div>
                                <p className="text-xs text-gray-400 mt-1">
                                    Deixe em branco para gerar automaticamente
                                </p>
                            </div>

                            {/* Expires At */}
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">
                                    Data de Expiração (Opcional)
                                </label>
                                <input
                                    type="datetime-local"
                                    value={expiresAt}
                                    onChange={(e) => setExpiresAt(e.target.value)}
                                    className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-primary"
                                />
                            </div>
                        </div>

                        <div className="p-6 border-t border-gray-100 dark:border-gray-800 flex gap-3">
                            <button
                                onClick={() => setShowCreateModal(false)}
                                className="flex-1 px-6 py-3 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-bold rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={handleCreateURL}
                                disabled={isCreating || !originalUrl}
                                className="flex-1 px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-hover shadow-lg shadow-primary/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                                {isCreating ? (
                                    <>
                                        <div className="animate-spin size-5 border-2 border-white border-t-transparent rounded-full"></div>
                                        Criando...
                                    </>
                                ) : (
                                    <>
                                        <span className="material-symbols-outlined">add_link</span>
                                        Criar URL Curta
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default URLShortener;
