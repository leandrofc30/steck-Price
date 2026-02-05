import React, { useState, useEffect, useCallback } from 'react';

interface SettingsProps {
  currentUserRole?: any;
  permissions?: any;
  setPermissions?: any;
}

// Helper Component for Drag & Drop Upload
const ImageUploader: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  helperText?: string;
  aspect?: 'video' | 'auto';
}> = ({ label, value, onChange, helperText, aspect = 'auto' }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) onChange(event.target.result as string);
      };
      reader.readAsDataURL(file);
    }
  }, [onChange]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) onChange(event.target.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-2">
      <label className="text-xs font-bold text-gray-500 uppercase tracking-wider block">{label}</label>

      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative group border-2 border-dashed rounded-xl transition-all overflow-hidden ${isDragging ? 'border-primary bg-primary/5' : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800'
          }`}
      >
        {/* Preview Area */}
        {value ? (
          <div className={`relative w-full ${aspect === 'video' ? 'aspect-video' : 'h-32'} bg-checkerboard`}>
            <img src={value} alt="Preview" className="w-full h-full object-contain" />

            {/* Hover Overlay with Delete/Change */}
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
              <label className="cursor-pointer p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors">
                <span className="material-symbols-outlined">edit</span>
                <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
              </label>
              <button onClick={() => onChange('')} className="p-2 bg-red-500/80 hover:bg-red-500 rounded-full text-white transition-colors">
                <span className="material-symbols-outlined">delete</span>
              </button>
            </div>
          </div>
        ) : (
          <div className={`flex flex-col items-center justify-center text-center p-8 ${aspect === 'video' ? 'aspect-video' : 'h-32'}`}>
            <div className={`size-12 rounded-full flex items-center justify-center mb-3 transition-colors ${isDragging ? 'bg-primary text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-400'}`}>
              <span className="material-symbols-outlined text-2xl">cloud_upload</span>
            </div>
            <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
              Arrastar imagem ou <span className="text-primary cursor-pointer hover:underline">clicar para upload</span>
            </p>
            <p className="text-xs text-gray-400 mt-1">PNG, JPG (Max 2MB)</p>
            <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" accept="image/*" onChange={handleFileChange} />
          </div>
        )}
      </div>
      {helperText && <p className="text-[10px] text-gray-400">{helperText}</p>}
    </div>
  );
};

const Settings: React.FC<SettingsProps> = () => {
  // Tabs State
  const [activeTab, setActiveTab] = useState<'login' | 'panel'>('login');

  // Login Configs
  const [loginTitle, setLoginTitle] = useState('Transformando energia em soluções inteligentes.');
  const [loginSubtitle, setLoginSubtitle] = useState('Acesse o portal de gestão para controlar tarefas e atendimentos com a eficiência e segurança que sua equipe precisa.');
  const [bgUrl, setBgUrl] = useState('');

  // Panel Configs
  const [logoLight, setLogoLight] = useState(''); // Logo for Dark Bg (Commonly Login + Dark Sidebar)
  const [logoDark, setLogoDark] = useState('');   // Logo for Light Bg (Light Sidebar)

  const [isSaving, setIsSaving] = useState(false);

  // Load Settings
  useEffect(() => {
    // Login
    const t = localStorage.getItem('steck_login_title');
    const s = localStorage.getItem('steck_login_subtitle');
    const b = localStorage.getItem('steck_login_bg');
    if (t) setLoginTitle(t);
    if (s) setLoginSubtitle(s);
    if (b) setBgUrl(b);

    // Panel
    const ll = localStorage.getItem('steck_logo_light');
    const ld = localStorage.getItem('steck_logo_dark');
    if (ll) setLogoLight(ll);
    if (ld) setLogoDark(ld);
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    await new Promise(r => setTimeout(r, 600));

    localStorage.setItem('steck_login_title', loginTitle);
    localStorage.setItem('steck_login_subtitle', loginSubtitle);
    localStorage.setItem('steck_login_bg', bgUrl);
    localStorage.setItem('steck_logo_light', logoLight);
    localStorage.setItem('steck_logo_dark', logoDark);

    alert('Configurações salvas!');
    setIsSaving(false);
  };

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20 max-w-5xl mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Design & Configuração</h1>
          <p className="text-gray-500 dark:text-gray-400 font-medium">Personalize a identidade visual da plataforma.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="px-8 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-hover shadow-lg shadow-primary/20 transition-all flex items-center gap-2 disabled:opacity-50"
        >
          <span className="material-symbols-outlined">{isSaving ? 'sync' : 'save'}</span>
          {isSaving ? 'Salvando...' : 'Salvar Tudo'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex p-1 bg-gray-100 dark:bg-gray-800 rounded-xl mr-auto">
        <button
          onClick={() => setActiveTab('login')}
          className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'login' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
        >
          <span className="material-symbols-outlined text-[18px]">wallpaper</span>
          Tela de Login
        </button>
        <button
          onClick={() => setActiveTab('panel')}
          className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'panel' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'}`}
        >
          <span className="material-symbols-outlined text-[18px]">dashboard</span>
          Painel Interno
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">

        {/* Main Content Areas */}
        <div className="md:col-span-2 space-y-8">

          {/* 1. TELA DE LOGIN */}
          {activeTab === 'login' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-left-4 duration-300">
              <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">image</span> Imagem de Fundo (Background)
                </h2>
                <ImageUploader
                  label=""
                  value={bgUrl}
                  onChange={setBgUrl}
                  aspect="video"
                  helperText="Recomendado: 1920x1080px (Alta resolução)."
                />
              </div>

              <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">text_fields</span> Textos de Boas-vindas
                </h2>

                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Título Principal</label>
                    <input
                      type="text"
                      value={loginTitle}
                      onChange={e => setLoginTitle(e.target.value)}
                      className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-primary font-bold text-lg"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Subtítulo</label>
                    <textarea
                      value={loginSubtitle}
                      onChange={e => setLoginSubtitle(e.target.value)}
                      rows={3}
                      className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-primary resize-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. PAINEL INTERNO */}
          {activeTab === 'panel' && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                  <span className="material-symbols-outlined text-purple-500">palette</span> Identidade Visual (Logos)
                </h2>
                <p className="text-sm text-gray-500 mb-8 border-b border-gray-100 dark:border-gray-800 pb-4">
                  Defina as logos que aparecerão no Menu Lateral e no Login.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Logo Light */}
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-black bg-gray-800 text-white uppercase">Tema Escuro</span>
                      <span className="text-xs text-gray-400 font-medium">Usada em fundos pretos (Login/Sidebar)</span>
                    </div>
                    <div className="p-4 bg-gray-900 rounded-t-xl border border-gray-700 border-b-0 flex items-center justify-center h-24">
                      {logoLight ? <img src={logoLight} className="h-12 object-contain" /> : <span className="text-white font-bold opacity-30">Sem Logo</span>}
                    </div>
                    <div className="p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-b-xl">
                      <ImageUploader
                        label="Upload Logo Clara (Branca)"
                        value={logoLight}
                        onChange={setLogoLight}
                        helperText="Formatos: PNG transparente (pref. branco)."
                      />
                    </div>
                  </div>

                  {/* Logo Dark */}
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-black bg-gray-100 text-gray-800 uppercase border border-gray-300">Tema Claro</span>
                      <span className="text-xs text-gray-400 font-medium">Usada em fundos brancos</span>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-t-xl border border-gray-200 border-b-0 flex items-center justify-center h-24">
                      {logoDark ? <img src={logoDark} className="h-12 object-contain" /> : <span className="text-gray-400 font-bold opacity-30">Sem Logo</span>}
                    </div>
                    <div className="p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-b-xl">
                      <ImageUploader
                        label="Upload Logo Escura"
                        value={logoDark}
                        onChange={setLogoDark}
                        helperText="Formatos: PNG ou SVG Colorido."
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Preview (Sticky) */}
        <div className="hidden md:block">
          <div className="sticky top-28 space-y-4">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-1">Preview em Tempo Real</h3>

            {/* Preview LOGIN */}
            {activeTab === 'login' && (
              <div className="relative aspect-[9/16] w-full rounded-2xl overflow-hidden shadow-2xl border-4 border-gray-800 bg-gray-900 group">
                {bgUrl && <img src={bgUrl} className="absolute inset-0 w-full h-full object-cover opacity-60" />}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 to-transparent flex flex-col justify-end p-6 pb-20">
                  <h4 className="text-white font-black text-xl leading-tight mb-2 line-clamp-3">{loginTitle}</h4>
                  <p className="text-gray-300 text-xs line-clamp-3">{loginSubtitle}</p>
                </div>
                {/* Fake Login Box */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-32 bg-white rounded-lg shadow-xl opacity-90 scale-75 blur-[1px]"></div>
              </div>
            )}

            {/* Preview PANEL */}
            {activeTab === 'panel' && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-4 space-y-4">
                <div className="flex gap-2 mb-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg w-fit">
                  <span className="text-[10px] font-bold px-2 py-1 rounded bg-white shadow-sm text-gray-800">Light</span>
                </div>
                {/* Sidebar Mockup Light */}
                <div className="flex h-32 bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
                  <div className="w-16 bg-white border-r border-gray-200 flex flex-col items-center py-4 gap-2">
                    {logoDark ? <img src={logoDark} className="w-8" /> : <div className="size-6 bg-primary rounded"></div>}
                    <div className="w-8 h-2 bg-gray-100 rounded mt-2"></div>
                    <div className="w-8 h-2 bg-gray-100 rounded"></div>
                  </div>
                  <div className="flex-1 p-3">
                    <div className="w-20 h-4 bg-gray-200 rounded mb-2"></div>
                    <div className="w-full h-16 bg-white rounded border border-gray-100"></div>
                  </div>
                </div>

                <div className="flex gap-2 mb-2 mt-4 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg w-fit">
                  <span className="text-[10px] font-bold px-2 py-1 rounded bg-gray-800 text-white">Dark</span>
                </div>
                {/* Sidebar Mockup Dark */}
                <div className="flex h-32 bg-gray-900 rounded-lg border border-gray-700 overflow-hidden">
                  <div className="w-16 bg-gray-950 border-r border-gray-800 flex flex-col items-center py-4 gap-2">
                    {logoLight ? <img src={logoLight} className="w-8" /> : <div className="size-6 bg-primary rounded"></div>}
                    <div className="w-8 h-2 bg-gray-800 rounded mt-2"></div>
                    <div className="w-8 h-2 bg-gray-800 rounded"></div>
                  </div>
                  <div className="flex-1 p-3">
                    <div className="w-20 h-4 bg-gray-800 rounded mb-2"></div>
                    <div className="w-full h-16 bg-gray-800/50 rounded border border-gray-700"></div>
                  </div>
                </div>

              </div>
            )}

          </div>
        </div>

      </div>
    </div>
  );
};

export default Settings;