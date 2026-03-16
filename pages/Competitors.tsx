import React, { useState, useEffect } from 'react';
import { fetchSteckProduct, syncSteckCatalog, getStoredProducts, comparePrices, getMonitoredSkuCount, getAllStoredProducts, addAndSyncProduct, compareSingleProduct } from '../services/dataService';
import { Product } from '../types';
import { utils, writeFile } from 'xlsx';
import { supabase } from '../services/supabase';

interface CompetitorsProps {
  activeView: 'table' | 'logs' | 'reports' | 'settings';
}

const Competitors: React.FC<CompetitorsProps> = ({ activeView }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [searchResult, setSearchResult] = useState<Product | null>(null);
  const [error, setError] = useState('');

  // Sync State
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState('');

  // Stored Products State
  const [storedProducts, setStoredProducts] = useState<any[]>([]);
  const [totalMonitored, setTotalMonitored] = useState(0);
  const [marketStats, setMarketStats] = useState({ winning: 0, losing: 0, avgDiff: 0 });

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [isTableLoading, setIsTableLoading] = useState(true);
  
  // activeTab is now derived from activeView prop
  const activeTab = activeView;
  
  const [logs, setLogs] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [configs, setConfigs] = useState<any[]>([]);
  const [mappings, setMappings] = useState<any[]>([]);
  const [expandedReport, setExpandedReport] = useState<string | null>(null);

  // Modals & Action State
  const [showSiteModal, setShowSiteModal] = useState(false);
  const [showMappingModal, setShowMappingModal] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [newSite, setNewSite] = useState({ site_name: '', base_url: '', search_url_pattern: '', selector_config: {} });
  const [newMapping, setNewMapping] = useState({ sku: '', site_name: '', external_identifier: '' });
  const [siteTestStatus, setSiteTestStatus] = useState<Record<string, { status: 'idle' | 'loading' | 'success' | 'error', message?: string }>>({});
  const [modalTestStatus, setModalTestStatus] = useState<{ status: 'idle' | 'loading' | 'success' | 'error', message?: string }>({ status: 'idle' });

  useEffect(() => {
    loadStoredProducts();
    loadMarketStats();
    if (activeTab === 'logs') loadLogs();
    if (activeTab === 'reports') loadReports();
    if (activeTab === 'settings') {
      loadConfigs();
      loadMappings();
    }
  }, [currentPage, pageSize, activeTab]);

  const loadConfigs = async () => {
    const { data } = await supabase.from('scraping_configs').select('*');
    if (data) setConfigs(data);
  };

  const loadMappings = async () => {
    const { data } = await supabase.from('product_site_mappings').select('*').limit(100).order('updated_at', { ascending: false });
    if (data) setMappings(data);
  };

  const handleSaveConfig = async () => {
    if (!newSite.site_name || !newSite.search_url_pattern) {
      alert('Nome e Padrão de Busca são obrigatórios.');
      return;
    }

    setIsSaving(true);
    const { error } = await supabase.from('scraping_configs').upsert({
      ...newSite,
      is_active: true,
      last_test_status: modalTestStatus.status === 'success' ? 'success' : 'pending',
      last_test_message: modalTestStatus.message || 'Aguardando validação inicial.',
      updated_at: new Date().toISOString()
    }, { onConflict: 'site_name' });

    if (!error) {
      setShowSiteModal(false);
      setNewSite({ site_name: '', base_url: '', search_url_pattern: '', selector_config: {} });
      loadConfigs();
    } else {
      alert('Erro ao salvar configuração: ' + error.message);
    }
    setIsSaving(false);
  };

  const handleSaveMapping = async () => {
    setIsSaving(true);
    const { error } = await supabase.from('product_site_mappings').upsert({
      ...newMapping,
      updated_at: new Date().toISOString()
    }, { onConflict: 'sku,site_name' });

    if (!error) {
      setShowMappingModal(false);
      setNewMapping({ sku: '', site_name: '', external_identifier: '' });
      loadMappings();
    } else {
      alert('Erro ao salvar mapeamento: ' + error.message);
    }
    setIsSaving(false);
  };

  const handleDeleteMapping = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este mapeamento?')) return;
    await supabase.from('product_site_mappings').delete().eq('id', id);
    loadMappings();
  };

  const handleDeleteSite = async (name: string) => {
    if (!confirm(`Tem certeza que deseja remover o site ${name}?`)) return;
    await supabase.from('scraping_configs').delete().eq('site_name', name);
    loadConfigs();
  };

  const handleTestConnection = async (pattern: string, identifier: string, isModal = false) => {
    if (isModal) setModalTestStatus({ status: 'loading' });
    else setSiteTestStatus(prev => ({ ...prev, [identifier]: { status: 'loading' } }));

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      // Use absolute URL for local hybrid testing
      const isLocal = window.location.hostname === 'localhost';
      const apiUrl = isLocal ? 'http://localhost:3000/api/scraper' : '/api/scraper';

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action: 'test_connection', url: pattern.includes('{query}') ? pattern.replace('{query}', 'SDD62C10') : pattern, identifier })
      });

      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }

      const result = await response.json();
      const success = result.found;

      const statusObj: any = {
        status: success ? 'success' : 'error',
        message: success ? `Conectado! Preço encontrado: R$ ${result.price}` : `Falha: ${result.error || 'Nenhum preço capturado. SKU SDD62C10 não encontrado.'}`
      };

      if (isModal) setModalTestStatus(statusObj);
      else {
        setSiteTestStatus(prev => ({ ...prev, [identifier]: statusObj }));
        loadConfigs(); // Refresh to show persistent status
      }

    } catch (e: any) {
      console.error('Test Connection Error:', e);
      const errorObj: any = { status: 'error', message: `Erro: ${e.message || 'Houve um erro na rede.'}` };
      if (isModal) setModalTestStatus(errorObj);
      else setSiteTestStatus(prev => ({ ...prev, [identifier]: errorObj }));
    }
  };

  const handleUrlDetection = (val: string) => {
    setUrlInput(val);
    try {
      if (!val.startsWith('http')) {
        setNewSite({ ...newSite, base_url: val });
        return;
      }
      const url = new URL(val);
      const baseUrl = url.origin;
      const hostname = url.hostname.replace('www.', '');
      const siteName = hostname.split('.')[0];

      let pattern = val;
      let found = false;

      const params = ['q', 'query', 's', 'k', 'ft', 'term', 'search', 'text'];
      for (const p of params) {
        if (url.searchParams.has(p)) {
          const regex = new RegExp(`([?&]${p}=)[^&]+`);
          pattern = val.replace(regex, `$1{query}`);
          found = true;
          break;
        }
      }

      if (!found) {
        const pathParts = url.pathname.split('/').filter(p => p);
        if (pathParts.length > 0) {
          const lastPart = pathParts[pathParts.length - 1];
          if (val.toLowerCase().includes('search') || val.toLowerCase().includes('busca')) {
            pattern = val.replace(lastPart, '{query}');
          }
        }
      }

      setNewSite(prev => ({
        ...prev,
        site_name: prev.site_name || siteName,
        base_url: baseUrl,
        search_url_pattern: pattern
      }));

      if (pattern.includes('{query}')) {
        handleTestConnection(pattern, siteName, true);
      }
    } catch (e) {
      setNewSite(prev => ({ ...prev, base_url: val }));
    }
  };

  const loadReports = async () => {
    const { data, error } = await supabase
      .from('market_sync_reports')
      .select('*')
      .order('start_at', { ascending: false })
      .limit(20);
    if (!error) setReports(data);
  };

  const loadLogs = async () => {
    const { data, error } = await supabase
      .from('market_scraper_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (!error) setLogs(data);
  };

  const loadMarketStats = async () => {
    const { getMarketStats } = await import('../services/dataService');
    const stats = await getMarketStats();
    setMarketStats({
      winning: stats.winning,
      losing: stats.losing,
      avgDiff: stats.avgDiff
    });
  };

  const loadStoredProducts = async () => {
    setIsTableLoading(true);
    const products = await getStoredProducts(currentPage, pageSize);
    setStoredProducts(products);
    const count = await getMonitoredSkuCount();
    setTotalMonitored(count);
    setIsTableLoading(false);
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const handlePageSizeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPageSize(Number(e.target.value));
    setCurrentPage(1);
  };

  const handleSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    setSyncStatus('Iniciando sincronização com a Loja Steck...');
    
    // Sincroniza catálogo da Steck
    await syncSteckCatalog((msg) => setSyncStatus(msg));
    
    setSyncStatus('Catálogo atualizado. Iniciando comparação de preços...');
    
    // Após atualizar o catálogo, roda a comparação com concorrentes
    await comparePrices((msg) => setSyncStatus(msg));
    
    setIsSyncing(false);
    setTimeout(() => setSyncStatus(''), 5000);
    loadStoredProducts();
    loadMarketStats();
  };

  // Deprecated: Merged into handleSync
  const handleCompare = async () => {
    await handleSync();
  };

  const handleSyncSingle = async (sku: string, sellerName: string) => {
    setIsSyncing(true);
    setSyncStatus(`Sincronizando SKU ${sku}...`);
    try {
      await compareSingleProduct(sku, sellerName);
      loadStoredProducts();
      setSyncStatus(`SKU ${sku} atualizado com sucesso!`);
    } catch (err) {
      setSyncStatus(`Erro ao sincronizar SKU ${sku}.`);
    } finally {
      setIsSyncing(false);
      setTimeout(() => setSyncStatus(''), 3000);
    }
  };

  const handleDeepSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsLoading(true);
    setError('');
    try {
      const product = await addAndSyncProduct(searchQuery);
      if (product) {
        setSearchResult(product);
        loadStoredProducts();
        loadMarketStats();
      } else {
        setError('Produto não encontrado mesmo na busca profunda.');
      }
    } catch (err) {
      setError('Erro durante a busca profunda.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const products = await getAllStoredProducts();
      if (products.length === 0) return alert('Não há dados.');
      const dataToExport = products.map(p => ({
        SKU: p.sku,
        Produto: p.name,
        'Preço Steck': p.price,
        'Preço Andra': p.price_andra || '-',
        'Preço Santil': p.price_santil || '-',
        'Atualizado em': new Date(p.last_price_check || p.updated_at).toLocaleString()
      }));
      const ws = utils.json_to_sheet(dataToExport);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, "Comparativo");
      writeFile(wb, "Relatorio_Comparativo_Steck.xlsx");
    } catch (err) {
      alert('Erro ao exportar.');
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsLoading(true);
    setError('');
    setSearchResult(null);
    try {
      const product = await fetchSteckProduct(searchQuery);
      if (product) setSearchResult(product);
      else setError('Produto não encontrado.');
    } catch (err) {
      setError('Erro ao buscar produto.');
    } finally {
      setIsLoading(false);
    }
  };

  const getDiff = (steckPrice: number, competitorPrice: number | null) => {
    if (!competitorPrice) return null;
    return ((competitorPrice - steckPrice) / steckPrice) * 100;
  };

  const totalPages = Math.ceil(totalMonitored / pageSize);
  const startRange = (currentPage - 1) * pageSize + 1;
  const endRange = Math.min(currentPage * pageSize, totalMonitored);

  const renderPagination = () => {
    return (
      <div className="p-4 bg-[#1e293b] border-y border-gray-800 flex flex-col md:flex-row justify-between items-center gap-4">
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-400">
            Mostrando <strong className="text-white">{totalMonitored > 0 ? startRange : 0}-{totalMonitored > 0 ? endRange : 0}</strong> de <strong className="text-white">{totalMonitored}</strong>
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-bold uppercase">Exibir:</span>
            <select value={pageSize} onChange={handlePageSizeChange} className="bg-[#0f172a] border border-gray-700 text-gray-300 text-xs font-bold rounded-lg px-2 py-1.5 focus:outline-none">
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={500}>500</option>
            </select>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} className="size-8 flex items-center justify-center rounded-lg border border-gray-700 bg-[#0f172a] text-gray-400 hover:bg-gray-800 disabled:opacity-50 transition-colors">
            <span className="material-symbols-outlined text-sm">chevron_left</span>
          </button>
          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
            let p = i + 1;
            if (totalPages > 5 && currentPage > 3) p = currentPage - 2 + i;
            if (p > 0 && p <= totalPages) {
              return (
                <button key={p} onClick={() => handlePageChange(p)} className={`size-8 flex items-center justify-center rounded-lg text-xs font-bold transition-all ${p === currentPage ? 'bg-white text-gray-900' : 'bg-[#0f172a] text-gray-400 border border-gray-700 hover:bg-gray-800'}`}>
                  {p}
                </button>
              );
            }
            return null;
          })}
          <button onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage >= totalPages} className="size-8 flex items-center justify-center rounded-lg border border-gray-700 bg-[#0f172a] text-gray-400 hover:bg-gray-800 disabled:opacity-50 transition-colors">
            <span className="material-symbols-outlined text-sm">chevron_right</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <h1 className="text-4xl font-black text-white tracking-tight">Market Intelligence</h1>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
              <span className="size-2 rounded-full bg-primary animate-pulse"></span>
              <span className="text-[11px] font-black text-primary uppercase tracking-wider">Live Tracking</span>
            </div>
          </div>
          <p className="text-gray-400 font-medium text-lg">Central de comando estratégico e análise competitiva em tempo real.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-gray-900 p-1.5 rounded-2xl border border-gray-800 shadow-sm">
            <button onClick={handleSync} disabled={isSyncing} className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold bg-primary text-white hover:bg-primary-hover shadow-lg transition-all">
              <span className={`material-symbols-outlined text-[20px] ${isSyncing ? 'animate-spin' : ''}`}>sync</span> 
              {isSyncing ? 'Sincronizando...' : 'Atualizar Catálogo & Preços'}
            </button>
          </div>
          <button onClick={handleExport} className="flex items-center gap-2 px-5 py-3 bg-gray-800 text-white rounded-2xl text-sm font-bold hover:bg-gray-700 border border-gray-700">
            <span className="material-symbols-outlined text-[20px]">download</span> Exportar
          </button>
        </div>
      </div>

      {/* Dashboard Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-white text-center">
        <div className="bg-gray-900 p-6 rounded-3xl border border-gray-800">
          <p className="text-xs font-bold text-gray-500 mb-2">Monitorados</p>
          <h3 className="text-3xl font-black">{totalMonitored}</h3>
        </div>
        <div className="bg-gray-900 p-6 rounded-3xl border border-gray-800">
          <p className="text-xs font-bold text-green-500 mb-2">Ganhando</p>
          <h3 className="text-3xl font-black">{marketStats.winning}</h3>
        </div>
        <div className="bg-gray-900 p-6 rounded-3xl border border-gray-800">
          <p className="text-xs font-bold text-red-500 mb-2">Mais Caros</p>
          <h3 className="text-3xl font-black">{marketStats.losing}</h3>
        </div>
        <div className="bg-gray-900 p-6 rounded-3xl border border-gray-800">
          <p className="text-xs font-bold text-blue-500 mb-2">Diferença vs Mercado</p>
          <h3 className="text-3xl font-black">{marketStats.avgDiff.toFixed(1)}%</h3>
        </div>
      </div>

      {syncStatus && (
        <div className="bg-blue-900/20 text-blue-300 px-6 py-4 rounded-2xl flex items-center gap-3 border border-blue-800">
          <span className="material-symbols-outlined animate-spin text-lg">cloud_sync</span>
          <p className="font-bold text-sm">{syncStatus}</p>
        </div>
      )}

      {/* Search Section */}
      <div className="bg-gray-900 p-6 rounded-2xl border border-gray-800">
        <form onSubmit={handleSearch} className="flex gap-4">
          <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Digite o SKU (ex: SCAM5BS1)..." className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white outline-none focus:ring-2 focus:ring-primary/50" />
          <button type="submit" disabled={isLoading} className="px-8 py-3 bg-primary text-white rounded-xl font-bold shadow-lg hover:bg-primary-hover transition-all">
            {isLoading ? 'Buscando...' : 'Buscar'}
          </button>
        </form>
        {searchResult && (
          <div className="mt-6 bg-gray-800 rounded-xl border border-gray-700 text-white overflow-hidden animate-in fade-in slide-in-from-top-4">
            {/* Header do Produto */}
            <div className="p-6 flex gap-6 border-b border-gray-700">
              <div className="size-24 rounded-lg bg-gray-900 flex items-center justify-center border border-gray-700 p-2">
                {searchResult.image ? <img src={searchResult.image} alt={searchResult.name} className="max-w-full max-h-full object-contain" /> : <span className="material-symbols-outlined text-3xl">inventory_2</span>}
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-black">{searchResult.name}</h3>
                <div className="flex items-center gap-3 mt-1">
                   <p className="text-sm text-gray-500 uppercase font-bold bg-gray-900 px-2 py-0.5 rounded">SKU: {searchResult.sku}</p>
                   <p className="text-sm text-gray-500 uppercase font-bold bg-gray-900 px-2 py-0.5 rounded">Categoria: {searchResult.category}</p>
                </div>
              </div>
            </div>

            {/* Tabela Comparativa */}
            <div className="grid grid-cols-4 divide-x divide-gray-700 bg-gray-800/50">
              {/* Coluna Steck */}
              <div className="p-4 flex flex-col items-center justify-center bg-red-500/5">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Steck</p>
                <p className="text-2xl font-black text-red-500">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(searchResult.price)}</p>
                <p className="text-[10px] text-gray-600 font-bold mt-1 uppercase">Preço Base</p>
              </div>

              {/* Coluna Andra */}
              <div className="p-4 flex flex-col items-center justify-center">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Andra</p>
                {searchResult.price_andra ? (
                  <>
                    <p className="text-xl font-bold text-white">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(searchResult.price_andra)}</p>
                    <div className={`text-[10px] font-bold px-1.5 py-0.5 rounded mt-1 ${
                      searchResult.price_andra > searchResult.price ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'
                    }`}>
                      {((searchResult.price_andra - searchResult.price) / searchResult.price * 100).toFixed(1)}%
                    </div>
                  </>
                ) : (
                  <span className="text-gray-600 text-xs font-medium">N/A</span>
                )}
              </div>

              {/* Coluna Santil */}
              <div className="p-4 flex flex-col items-center justify-center">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Santil</p>
                {searchResult.price_santil ? (
                  <>
                    <p className="text-xl font-bold text-white">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(searchResult.price_santil)}</p>
                    <div className={`text-[10px] font-bold px-1.5 py-0.5 rounded mt-1 ${
                      searchResult.price_santil > searchResult.price ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'
                    }`}>
                      {((searchResult.price_santil - searchResult.price) / searchResult.price * 100).toFixed(1)}%
                    </div>
                  </>
                ) : (
                  <span className="text-gray-600 text-xs font-medium">N/A</span>
                )}
              </div>

               {/* Coluna Advisor (Exemplo) */}
               <div className="p-4 flex flex-col items-center justify-center">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Advisor</p>
                <span className="text-gray-600 text-xs font-medium">N/A</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden shadow-2xl">
        {/* Removed internal tab navigation as it is now in the sidebar */}
        
        {activeTab === 'table' ? (
          <div className="overflow-x-auto">
            <div className="flex items-center justify-between p-4 border-b border-gray-800">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">price_check</span>
                Comparativo de Preços
              </h2>
              <div className="flex gap-2">
                {renderPagination()}
              </div>
            </div>
            <table className="w-full text-left">
              <thead>
                <tr className="bg-gray-900 border-b border-gray-800">
                  <th className="py-4 px-6 text-[10px] font-black text-gray-500 uppercase tracking-widest">Produto</th>
                  <th className="py-4 px-6 text-[10px] font-black text-red-500 uppercase tracking-widest text-right">Steck</th>
                  <th className="py-4 px-6 text-[10px] font-black text-gray-500 uppercase tracking-widest text-right">Andra</th>
                  <th className="py-4 px-6 text-[10px] font-black text-gray-500 uppercase tracking-widest text-right">Santil</th>
                  <th className="py-4 px-6 text-[10px] font-black text-primary uppercase tracking-widest text-right">Advisor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800 text-white">
                {storedProducts.map(p => (
                  <tr key={p.sku} className="hover:bg-gray-800/50 transition-colors border-b border-gray-800/50">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-4">
                        <div className="size-12 min-w-[48px] bg-white rounded-lg p-1 border border-gray-700 overflow-hidden flex items-center justify-center">
                          {p.image_url ?
                            <img src={p.image_url} alt={p.name} className="max-w-full max-h-full object-contain" /> :
                            <span className="material-symbols-outlined text-gray-400">image_not_supported</span>
                          }
                        </div>
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">SKU: {p.sku}</span>
                            {p.seller_name && p.seller_name !== 'Steck' && (
                              <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase bg-orange-500/20 text-orange-400 border border-orange-500/30">
                                {p.seller_name}
                              </span>
                            )}
                          </div>
                          <div className="text-sm font-bold text-white line-clamp-2 max-w-[350px]" title={p.name}>
                            {p.name}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-right font-black text-red-500 text-base border-x border-gray-800/50 bg-red-500/5">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(p.price)}
                    </td>
                    <td className="py-4 px-6 text-center text-gray-600 font-bold border-r border-gray-800/50">
                      -
                      <div className="mt-1"><span className="px-2 py-0.5 rounded-full bg-gray-800 text-[9px] uppercase border border-gray-700">N/A</span></div>
                    </td>
                    <td className="py-4 px-6 text-right border-r border-gray-800/50">
                      <div className="text-sm font-bold">{p.price_andra ? `R$ ${p.price_andra.toFixed(2)}` : '-'}</div>
                      {p.price_andra && (
                        <div className={`mt-1 inline-flex px-1.5 py-0.5 rounded text-[10px] font-black ${getDiff(p.price, p.price_andra)! > 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                          {(getDiff(p.price, p.price_andra)! > 0 ? '+' : '')}{getDiff(p.price, p.price_andra)!.toFixed(0)}%
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="text-sm font-bold">{p.price_santil ? `R$ ${p.price_santil.toFixed(2)}` : '-'}</div>
                      {p.price_santil && (
                        <div className={`mt-1 inline-flex px-1.5 py-0.5 rounded text-[10px] font-black ${getDiff(p.price, p.price_santil)! > 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                          {(getDiff(p.price, p.price_santil)! > 0 ? '+' : '')}{getDiff(p.price, p.price_santil)!.toFixed(0)}%
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'logs' ? (
          <div className="p-4 bg-[#0f172a] space-y-2 min-h-[400px]">
            {logs.map(log => (
              <div key={log.id} className="p-3 bg-gray-900 border border-gray-800 rounded-lg flex items-start gap-3">
                <span className={`material-symbols-outlined text-sm ${log.level === 'ERROR' ? 'text-red-500' : 'text-blue-500'}`}>
                  {log.level === 'ERROR' ? 'error' : 'info'}
                </span>
                <div>
                  <div className="text-[10px] text-gray-500 font-bold uppercase">{log.service} | {new Date(log.created_at).toLocaleString()}</div>
                  <div className="text-sm text-gray-300">{log.message}</div>
                </div>
              </div>
            ))}
          </div>
        ) : activeTab === 'reports' ? (
          <div className="p-4 bg-[#0f172a] space-y-4 min-h-[400px]">
            {reports.map(report => (
              <div key={report.id} className="p-4 bg-gray-900 border border-gray-800 rounded-2xl flex justify-between items-center">
                <div className="text-white">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`size-2 rounded-full ${report.status === 'completed' ? 'bg-green-500' : 'bg-blue-500 animate-pulse'}`}></span>
                    <span className="text-xs font-black uppercase">Sinc # {report.id.slice(0, 8)}</span>
                  </div>
                  <div className="text-[10px] text-gray-500">{new Date(report.start_at).toLocaleString()} | {report.total_skus} SKUs</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-black text-white">{report.total_skus} Processados</div>
                  <div className="text-[10px] text-green-500 font-bold uppercase">{Object.keys(report.sites_stats || {}).length} Canais Ativos</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Settings View */
          <div className="p-6 bg-[#0f172a] space-y-8 min-h-[500px]">
            <div>
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-black text-white uppercase tracking-wider">Gestão de Concorrentes</h3>
                <button onClick={() => { setUrlInput(''); setNewSite({ site_name: '', base_url: '', search_url_pattern: '', selector_config: {} }); setModalTestStatus({ status: 'idle' }); setShowSiteModal(true); }} className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-black shadow-lg shadow-primary/20">Novo Site</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {configs.map(site => (
                  <div key={site.site_name} className="p-5 bg-gray-900 border border-gray-800 rounded-2xl group hover:border-gray-700 transition-all">
                    <div className="flex justify-between items-start mb-4">
                      <h4 className="font-black text-white uppercase tracking-wider">{site.site_name}</h4>
                      <div className="flex gap-2">
                        <button onClick={() => { setNewSite(site); setUrlInput(site.search_url_pattern); setShowSiteModal(true); }} className="text-gray-500 hover:text-white"><span className="material-symbols-outlined text-sm">edit</span></button>
                        <button onClick={() => handleDeleteSite(site.site_name)} className="text-red-500 hover:text-red-400"><span className="material-symbols-outlined text-sm">delete</span></button>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div className="bg-black/30 p-2 rounded-lg border border-white/5 font-mono text-[10px] text-gray-500 truncate">{site.search_url_pattern}</div>
                      <button
                        onClick={() => handleTestConnection(site.search_url_pattern, site.site_name)}
                        className={`w-full py-2.5 rounded-xl border text-[10px] font-black uppercase transition-all flex items-center justify-center gap-2 ${(siteTestStatus[site.site_name]?.status || site.last_test_status) === 'success' ? 'bg-green-500/10 border-green-500/30 text-green-400' :
                          (siteTestStatus[site.site_name]?.status || site.last_test_status) === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-400' :
                            'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10 hover:text-white'
                          }`}>
                        {siteTestStatus[site.site_name]?.status === 'loading' ? 'Testando...' : (
                          <>
                            <span className="material-symbols-outlined text-sm">{(siteTestStatus[site.site_name]?.status || site.last_test_status) === 'success' ? 'check_circle' : (siteTestStatus[site.site_name]?.status || site.last_test_status) === 'error' ? 'error' : 'play_circle'}</span>
                            {(siteTestStatus[site.site_name]?.status || site.last_test_status) === 'success' ? 'Conexão OK' : (siteTestStatus[site.site_name]?.status || site.last_test_status) === 'error' ? 'Falha' : 'Verificar Conexão'}
                          </>
                        )}
                      </button>
                      {(siteTestStatus[site.site_name]?.message || site.last_test_message) && (
                        <div className={`p-2 rounded-lg text-[9px] font-bold text-center leading-relaxed ${(siteTestStatus[site.site_name]?.status || site.last_test_status) === 'success' ? 'bg-green-500/5 text-green-500/60' : 'bg-red-500/5 text-red-500/80'
                          }`}>
                          {siteTestStatus[site.site_name]?.message || site.last_test_message}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="h-px bg-gray-800"></div>

            <div>
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-black text-white uppercase tracking-wider">Mapeamento de IDs</h3>
                <button onClick={() => setShowMappingModal(true)} className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-black shadow-lg shadow-primary/20">Novo Vínculo</button>
              </div>
              <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-gray-900 border-b border-gray-800">
                      <th className="py-3 px-6 text-[10px] font-black text-gray-500 uppercase">SKU</th>
                      <th className="py-3 px-6 text-[10px] font-black text-gray-500 uppercase">Site</th>
                      <th className="py-3 px-6 text-[10px] font-black text-gray-500 uppercase text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="text-white divide-y divide-gray-800">
                    {mappings.map(map => (
                      <tr key={map.id}>
                        <td className="py-3 px-6 text-sm font-bold">{map.sku}</td>
                        <td className="py-3 px-6 text-xs font-bold text-primary">{map.site_name}</td>
                        <td className="py-3 px-6 text-right">
                          <button onClick={() => handleDeleteMapping(map.id)} className="text-gray-500 hover:text-red-500"><span className="material-symbols-outlined text-xs">delete</span></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Site Modal */}
      {showSiteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="bg-[#1e293b] border border-gray-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-gray-800 flex justify-between items-center">
              <h3 className="text-lg font-black text-white uppercase tracking-wider">Configurar Concorrente</h3>
              <button onClick={() => setShowSiteModal(false)} className="text-gray-500 hover:text-white"><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="p-6 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">URL da Loja ou Busca</label>
                <div className="relative">
                  <input
                    value={urlInput}
                    onChange={e => handleUrlDetection(e.target.value)}
                    className={`w-full bg-[#0f172a] border rounded-xl pl-4 pr-12 py-4 text-white text-sm outline-none transition-all ${modalTestStatus.status === 'loading' ? 'border-blue-500/50' :
                      modalTestStatus.status === 'success' ? 'border-green-500/50' :
                        modalTestStatus.status === 'error' ? 'border-red-500/50' : 'border-gray-800 focus:border-primary'
                      }`}
                    placeholder="Cole o link aqui (ex: santil.com.br)..."
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    {modalTestStatus.status === 'loading' && <span className="material-symbols-outlined animate-spin text-blue-500">sync</span>}
                    {modalTestStatus.status === 'success' && <span className="material-symbols-outlined text-green-500">check_circle</span>}
                    {modalTestStatus.status === 'error' && <span className="material-symbols-outlined text-red-500">error</span>}
                  </div>
                </div>
                {modalTestStatus.status === 'loading' && (
                  <p className="text-xs text-blue-400 font-bold animate-pulse pl-1">Configurando e testando conexão...</p>
                )}
                {modalTestStatus.status === 'success' && (
                  <p className="text-xs text-green-400 font-bold pl-1">Configurado e OK! Preço detectado.</p>
                )}
                {modalTestStatus.status === 'error' && (
                  <p className="text-xs text-red-400 font-bold pl-1">{modalTestStatus.message}</p>
                )}
              </div>

              {/* Advanced / Auto-detected Fields */}
              {(newSite.site_name || modalTestStatus.status !== 'idle') && (
                <div className="p-4 bg-gray-900/50 rounded-xl border border-gray-800 space-y-4 animate-in slide-in-from-top-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">Nome Identificado</label>
                      <input value={newSite.site_name} onChange={e => setNewSite({ ...newSite, site_name: e.target.value })} className="w-full bg-[#0f172a] border border-gray-800 rounded-lg px-3 py-2 text-white text-xs outline-none" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">Padrão de URL</label>
                      <input value={newSite.search_url_pattern} readOnly className="w-full bg-[#0f172a] border border-gray-800 rounded-lg px-3 py-2 text-gray-400 text-xs outline-none font-mono truncate" />
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="p-6 bg-black/30 border-t border-gray-800 flex gap-3">
              <button onClick={() => setShowSiteModal(false)} className="flex-1 py-3 text-sm font-bold text-gray-400 hover:text-white transition-colors">Cancelar</button>
              <button
                onClick={handleSaveConfig}
                disabled={isSaving || modalTestStatus.status === 'loading' || modalTestStatus.status === 'error'}
                className="flex-1 py-3 bg-primary text-white rounded-xl text-sm font-black shadow-lg shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary-hover transition-all"
              >
                {isSaving ? 'Salvando...' : 'Confirmar e Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mapping Modal */}
      {showMappingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="bg-[#1e293b] border border-gray-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-gray-800 flex justify-between items-center bg-[#0f172a]/50">
              <h3 className="text-lg font-black text-white uppercase tracking-wider">Novo Vínculo</h3>
              <button onClick={() => setShowMappingModal(false)} className="text-gray-500 hover:text-white"><span className="material-symbols-outlined">close</span></button>
            </div>
            <div className="p-6 space-y-4 text-white">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest font-mono">SKU Steck</label>
                <input value={newMapping.sku} onChange={e => setNewMapping({ ...newMapping, sku: e.target.value.toUpperCase() })} className="w-full bg-[#0f172a] border border-gray-800 rounded-xl px-4 py-3 outline-none focus:border-primary" placeholder="ex: SDD62C10" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest font-mono">Site Concorrente</label>
                <select value={newMapping.site_name} onChange={e => setNewMapping({ ...newMapping, site_name: e.target.value })} className="w-full bg-[#0f172a] border border-gray-800 rounded-xl px-4 py-3 outline-none appearance-none">
                  <option value="">Selecione...</option>
                  {configs.map(c => <option key={c.site_name} value={c.site_name}>{c.site_name.toUpperCase()}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest font-mono">ID Externo</label>
                <input value={newMapping.external_identifier} onChange={e => setNewMapping({ ...newMapping, external_identifier: e.target.value })} className="w-full bg-[#0f172a] border border-gray-800 rounded-xl px-4 py-3 outline-none" placeholder="123456" />
              </div>
            </div>
            <div className="p-6 bg-black/30 border-t border-gray-800 flex gap-3">
              <button onClick={() => setShowMappingModal(false)} className="flex-1 py-4 text-sm font-bold text-gray-500 uppercase">Cancelar</button>
              <button onClick={handleSaveMapping} disabled={isSaving || !newMapping.sku || !newMapping.site_name} className="flex-1 py-4 bg-primary text-white rounded-2xl text-sm font-black shadow-lg shadow-primary/25 disabled:opacity-50">{isSaving ? 'Salvando...' : 'Salvar Vínculo'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Competitors;