import React, { useState, useEffect } from 'react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import MasterData from './pages/MasterData';
import Competitors from './pages/Competitors';
import Tasks from './pages/Tasks';
import Users from './pages/Users';
import Settings from './pages/Settings';
import CreateTask from './pages/CreateTask';
import Drive from './pages/Drive';
import URLShortener from './pages/URLShortener';
import { Page, Task, Role } from './types';
import { mockTasks, defaultPermissions } from './services/dataService';

import { useAuth } from './contexts/AuthContext';
import Register from './pages/Register';

const App: React.FC = () => {
  const { user: authUser, signOut } = useAuth();
  const [currentPage, setCurrentPage] = useState<Page>(Page.DASHBOARD); // Default to dashboard, login check handles redirect
  const [currentUser, setCurrentUser] = useState<{ name: string, role: Role } | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [tasks, setTasks] = useState<Task[]>(mockTasks);
  const [showRegister, setShowRegister] = useState(false);

  // Theme State
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Branding State
  const [logos, setLogos] = useState({ light: '', dark: '' });

  // Permissions State (Loaded from localStorage or defaults)
  const [permissions, setPermissions] = useState<any>(() => {
    const saved = localStorage.getItem('rolePermissions');
    return saved ? JSON.parse(saved) : defaultPermissions;
  });

  // Persist permissions changes
  useEffect(() => {
    localStorage.setItem('rolePermissions', JSON.stringify(permissions));
  }, [permissions]);

  // Initialize theme & Logos
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    if (savedTheme) {
      setTheme(savedTheme);
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
      document.documentElement.classList.add('dark');
    }

    // Load Logos
    const lLight = localStorage.getItem('steck_logo_light');
    const lDark = localStorage.getItem('steck_logo_dark');
    setLogos({ light: lLight || '', dark: lDark || '' });
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };

  // Sync Real Auth with App State
  useEffect(() => {
    if (authUser) {
      setCurrentUser({
        name: authUser.name || 'Usuário',
        role: authUser.role
      });
      setCurrentPage(Page.DASHBOARD);
    }
  }, [authUser]);

  const handleLogin = (role: Role) => {
    // Simulation Login
    setCurrentUser({
      name: role === Role.SUPER_ADMIN ? 'Roberto Silva' : role === Role.ADMIN ? 'Carlos Admin' : 'Usuário Steck',
      role: role
    });
    setCurrentPage(Page.DASHBOARD);
  };

  const handleLogout = async () => {
    await signOut(); // Clear Real Auth
    setCurrentUser(null); // Clear Simulation Auth
    setCurrentPage(Page.LOGIN);
  };

  const handleAddTask = (newTask: Task) => {
    setTasks(prev => [newTask, ...prev]);
    setCurrentPage(Page.TASKS);
  };

  const handleUpdateTasks = (updatedTasks: Task[]) => {
    setTasks(updatedTasks);
  };

  // RBAC Check function
  const hasAccess = (page: Page) => {
    if (!currentUser) return false;
    if (currentUser.role === Role.SUPER_ADMIN) return true;
    return permissions[currentUser.role]?.[page] ?? false;
  };

  // Render Logic
  if (showRegister) {
    return <Register onBackToLogin={() => setShowRegister(false)} />;
  }

  // Render Login if not authenticated
  if (!currentUser) {
    return <Login onLogin={handleLogin} onRegisterClick={() => setShowRegister(true)} />;
  }

  // Common Layout for logged-in pages
  return (
    <div className="flex h-screen overflow-hidden bg-[#f9fafb] dark:bg-[#0b0f19] transition-colors duration-300">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex w-[280px] bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800 flex-col z-30 shadow-[4px_0_24px_rgba(0,0,0,0.02)] transition-colors duration-300">
        <div className="p-8">
          <div className="flex items-center gap-3 h-12">
            {/* Logic: 
                If Dark Theme -> Use Logo Light (White text for dark bg).
                If Light Theme -> Use Logo Dark (Black text for white bg).
                
                Note: 'logoLight' var means "Logo aimed for Dark Backgrounds" (usually white color).
            */}
            {(theme === 'dark' && logos.light) ? (
              <img src={logos.light} alt="Steck Logo" className="h-10 w-auto object-contain animate-in fade-in zoom-in duration-300" />
            ) : (theme === 'light' && logos.dark) ? (
              <img src={logos.dark} alt="Steck Logo" className="h-10 w-auto object-contain animate-in fade-in zoom-in duration-300" />
            ) : (
              <>
                <div className="size-10 bg-primary rounded-xl flex items-center justify-center text-white shadow-glow transform rotate-3">
                  <span className="material-symbols-outlined text-2xl">bolt</span>
                </div>
                <div className="flex flex-col">
                  <h1 className="text-xl font-black text-gray-900 dark:text-white leading-none tracking-tight">Steck</h1>
                  <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mt-1">Enterprise</span>
                </div>
              </>
            )}
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
          {hasAccess(Page.DASHBOARD) && (
            <button
              onClick={() => setCurrentPage(Page.DASHBOARD)}
              className={`relative flex w-full items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-200 group ${currentPage === Page.DASHBOARD
                ? 'bg-primary-light dark:bg-primary/10 text-primary font-semibold shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                }`}
            >
              <span className={`material-symbols-outlined transition-transform group-hover:scale-110 ${currentPage === Page.DASHBOARD ? 'fill' : ''}`}>dashboard</span>
              <span className="text-sm">Dashboard</span>
              {currentPage === Page.DASHBOARD && <div className="absolute right-3 w-1.5 h-1.5 rounded-full bg-primary"></div>}
            </button>
          )}

          {hasAccess(Page.TASKS) && (
            <button
              onClick={() => setCurrentPage(Page.TASKS)}
              className={`relative flex w-full items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-200 group ${currentPage === Page.TASKS || currentPage === Page.CREATE_TASK
                ? 'bg-primary-light dark:bg-primary/10 text-primary font-semibold shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                }`}
            >
              <span className={`material-symbols-outlined transition-transform group-hover:scale-110 ${currentPage === Page.TASKS || currentPage === Page.CREATE_TASK ? 'fill' : ''}`}>checklist</span>
              <span className="text-sm">Tarefas</span>
              <span className="ml-auto bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 text-[10px] font-bold px-2 py-0.5 rounded-md group-hover:bg-white dark:group-hover:bg-gray-700">4</span>
            </button>
          )}


          {(hasAccess(Page.MASTER_DATA) || hasAccess(Page.COMPETITORS) || hasAccess(Page.DRIVE) || hasAccess(Page.URL_SHORTENER)) && (
            <div className="pt-6 pb-3 px-4">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Gestão</p>
            </div>
          )}

          {hasAccess(Page.MASTER_DATA) && (
            <button
              onClick={() => setCurrentPage(Page.MASTER_DATA)}
              className={`relative flex w-full items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-200 group ${currentPage === Page.MASTER_DATA
                ? 'bg-primary-light dark:bg-primary/10 text-primary font-semibold shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                }`}
            >
              <span className={`material-symbols-outlined transition-transform group-hover:scale-110 ${currentPage === Page.MASTER_DATA ? 'fill' : ''}`}>inventory_2</span>
              <span className="text-sm">Master Data</span>
            </button>
          )}

          {hasAccess(Page.COMPETITORS) && (
            <button
              onClick={() => setCurrentPage(Page.COMPETITORS)}
              className={`relative flex w-full items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-200 group ${currentPage === Page.COMPETITORS
                ? 'bg-primary-light dark:bg-primary/10 text-primary font-semibold shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                }`}
            >
              <span className={`material-symbols-outlined transition-transform group-hover:scale-110 ${currentPage === Page.COMPETITORS ? 'fill' : ''}`}>price_check</span>
              <span className="text-sm">Comparativo</span>
            </button>
          )}

          {hasAccess(Page.DRIVE) && (
            <button
              onClick={() => setCurrentPage(Page.DRIVE)}
              className={`relative flex w-full items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-200 group ${currentPage === Page.DRIVE
                ? 'bg-primary-light dark:bg-primary/10 text-primary font-semibold shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                }`}
            >
              <span className={`material-symbols-outlined transition-transform group-hover:scale-110 ${currentPage === Page.DRIVE ? 'fill' : ''}`}>folder_shared</span>
              <span className="text-sm">Drive de Arquivos</span>
            </button>
          )}

          {hasAccess(Page.URL_SHORTENER) && (
            <button
              onClick={() => setCurrentPage(Page.URL_SHORTENER)}
              className={`relative flex w-full items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-200 group ${currentPage === Page.URL_SHORTENER
                ? 'bg-primary-light dark:bg-primary/10 text-primary font-semibold shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                }`}
            >
              <span className={`material-symbols-outlined transition-transform group-hover:scale-110 ${currentPage === Page.URL_SHORTENER ? 'fill' : ''}`}>link</span>
              <span className="text-sm">Encurtador de URL</span>
            </button>
          )}

          {(hasAccess(Page.USERS) || hasAccess(Page.SETTINGS)) && (
            <div className="pt-6 pb-3 px-4">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Sistema</p>
            </div>
          )}

          {hasAccess(Page.USERS) && (
            <button
              onClick={() => setCurrentPage(Page.USERS)}
              className={`relative flex w-full items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-200 group ${currentPage === Page.USERS
                ? 'bg-primary-light dark:bg-primary/10 text-primary font-semibold shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                }`}
            >
              <span className={`material-symbols-outlined transition-transform group-hover:scale-110 ${currentPage === Page.USERS ? 'fill' : ''}`}>group</span>
              <span className="text-sm">Usuários</span>
            </button>
          )}

          {hasAccess(Page.SETTINGS) && (
            <button
              onClick={() => setCurrentPage(Page.SETTINGS)}
              className={`relative flex w-full items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-200 group ${currentPage === Page.SETTINGS
                ? 'bg-primary-light dark:bg-primary/10 text-primary font-semibold shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
                }`}
            >
              <span className={`material-symbols-outlined transition-transform group-hover:scale-110 ${currentPage === Page.SETTINGS ? 'fill' : ''}`}>settings</span>
              <span className="text-sm">Configurações</span>
            </button>
          )}
        </nav>

        {/* Bottom Actions */}
        <div className="p-4 border-t border-gray-50 dark:border-gray-800 mx-4 mb-4 space-y-1">
          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="flex w-full items-center gap-3 px-4 py-3 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white transition-colors group"
          >
            <span className="material-symbols-outlined group-hover:rotate-45 transition-transform">
              {theme === 'light' ? 'dark_mode' : 'light_mode'}
            </span>
            <span className="text-sm font-medium">{theme === 'light' ? 'Modo Escuro' : 'Modo Claro'}</span>
          </button>

          <button onClick={handleLogout} className="flex w-full items-center gap-3 px-4 py-3 rounded-xl text-gray-500 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 transition-colors group">
            <span className="material-symbols-outlined group-hover:-translate-x-1 transition-transform">logout</span>
            <span className="text-sm font-medium">Sair da conta</span>
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Top Header - Glassmorphism */}
        <header className="sticky top-0 z-20 h-20 flex items-center justify-between px-6 lg:px-10 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-200/50 dark:border-gray-800/50 transition-colors duration-300">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="lg:hidden p-2 -ml-2 text-gray-500 dark:text-gray-400 hover:text-primary rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              <span className="material-symbols-outlined">menu</span>
            </button>
            <h2 className="text-xl font-bold text-gray-800 dark:text-white lg:hidden tracking-tight">Steck</h2>
          </div>

          <div className="flex items-center gap-6 w-full justify-end">
            <div className="flex items-center gap-3 mr-4 pr-4 border-r border-gray-100 dark:border-gray-800">
              <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${currentUser.role === Role.SUPER_ADMIN ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                }`}>
                {currentUser.role}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <button className="relative size-10 flex items-center justify-center rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white transition-colors">
                <span className="material-symbols-outlined text-[22px]">notifications</span>
                <span className="absolute top-2.5 right-2.5 size-2 bg-primary rounded-full border-2 border-white dark:border-gray-900"></span>
              </button>

              <div className="h-8 w-px bg-gray-200/60 dark:bg-gray-700/60"></div>

              <div className="flex items-center gap-3 cursor-pointer pl-1 hover:opacity-80 transition-opacity">
                <div className="bg-gradient-to-br from-gray-800 to-gray-600 rounded-full size-10 flex items-center justify-center text-white font-bold border-2 border-white dark:border-gray-800 shadow-sm">
                  {currentUser.name.charAt(0)}
                </div>
                <div className="hidden md:block">
                  <p className="text-sm font-bold text-gray-900 dark:text-white leading-none">{currentUser.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 font-medium">{currentUser.role}</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Content Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-10 scroll-smooth">
          <div className="max-w-[1600px] mx-auto w-full pb-10 text-gray-900 dark:text-white">
            {!hasAccess(currentPage) ? (
              <div className="flex flex-col items-center justify-center py-20 text-center animate-in fade-in duration-500">
                <div className="size-24 rounded-full bg-red-50 dark:bg-red-900/20 text-red-500 flex items-center justify-center mb-6">
                  <span className="material-symbols-outlined text-5xl">lock</span>
                </div>
                <h2 className="text-2xl font-black text-gray-900 dark:text-white">Acesso Restrito</h2>
                <p className="text-gray-500 dark:text-gray-400 max-w-sm mt-2">Você não possui permissões para visualizar esta página. Entre em contato com o Super Admin se acredita que isto é um erro.</p>
                <button onClick={() => setCurrentPage(Page.DASHBOARD)} className="mt-8 px-6 py-3 bg-primary text-white rounded-xl font-bold shadow-lg hover:bg-primary-hover transition-all">
                  Voltar ao Dashboard
                </button>
              </div>
            ) : (
              <>
                {currentPage === Page.DASHBOARD && <Dashboard tasks={tasks} />}
                {currentPage === Page.TASKS && (
                  <Tasks
                    tasks={tasks}
                    onUpdateTasks={handleUpdateTasks}
                    onNavigateCreate={() => setCurrentPage(Page.CREATE_TASK)}
                  />
                )}
                {currentPage === Page.CREATE_TASK && (
                  <CreateTask
                    onSave={handleAddTask}
                    onCancel={() => setCurrentPage(Page.TASKS)}
                  />
                )}
                {currentPage === Page.MASTER_DATA && <MasterData />}
                {currentPage === Page.COMPETITORS && <Competitors />}
                {currentPage === Page.USERS && <Users />}
                {currentPage === Page.SETTINGS && (
                  <Settings
                    currentUserRole={currentUser.role}
                    permissions={permissions}
                    setPermissions={setPermissions}
                  />
                )}
                {currentPage === Page.DRIVE && <Drive />}
                {currentPage === Page.URL_SHORTENER && <URLShortener />}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;