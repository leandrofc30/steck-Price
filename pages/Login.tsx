import React, { useState, useEffect } from 'react';
import { Role } from '../types';
import { supabase } from '../services/supabase';

interface LoginProps {
  onLogin: (role: Role) => void;
  onRegisterClick: () => void;
}

const Login: React.FC<LoginProps> = ({ onLogin, onRegisterClick }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Settings loaded from Local/Storage
  const [settings, setSettings] = useState({
    title: 'Transformando energia em soluções inteligentes.',
    subtitle: 'Acesse o portal de gestão para controlar tarefas e atendimentos com a eficiência e segurança que sua equipe precisa.',
    bgUrl: 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80',
    logoLight: ''
  });

  useEffect(() => {
    const storedTitle = localStorage.getItem('steck_login_title');
    const storedSubtitle = localStorage.getItem('steck_login_subtitle');
    const storedBg = localStorage.getItem('steck_login_bg');
    const storedLogoLight = localStorage.getItem('steck_logo_light');

    setSettings(prev => ({
      ...prev,
      title: storedTitle || prev.title,
      subtitle: storedSubtitle || prev.subtitle,
      bgUrl: storedBg || prev.bgUrl,
      logoLight: storedLogoLight || ''
    }));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        alert('Erro ao fazer login: ' + error.message);
        return;
      }

      // If successful, we fetch the profile logic to get the role (handled by AuthContext globally)
      // For immediate feedback/routing in the current App structure:
      if (data.user) {
        // Optionally fetch profile here manually just to pass the role to onLogin immediately
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .single();

        // Map DB role string to Enum or access map
        // For now, if profile is missing, default to MEMBRO or keep legacy behavior?
        // Let's assume onLogin handles the view switch.
        const dbRole = profile?.role || 'membro';
        let appRole = Role.MEMBRO;

        // Simple mapping
        if (dbRole === 'super_admin') appRole = Role.SUPER_ADMIN;
        else if (dbRole === 'admin') appRole = Role.ADMIN;
        else if (dbRole === 'gestor') appRole = Role.GESTOR;
        else if (dbRole === 'parceiro') appRole = Role.PARCEIRO;

        onLogin(appRole);
      }

    } catch (err) {
      console.error(err);
      alert('Erro inesperado ao tentar logar.');
    } finally {
      setLoading(false);
    }
  };

  const simulationRoles = [
    { id: Role.SUPER_ADMIN, label: 'Super Admin', desc: 'Acesso total irrestrito', icon: 'shield_person', color: 'bg-primary' },
    { id: Role.ADMIN, label: 'Admin', desc: 'Controle operacional do sistema', icon: 'admin_panel_settings', color: 'bg-blue-600' },
    { id: Role.GESTOR, label: 'Gestor Steck', desc: 'Gestão de tarefas e dados', icon: 'manage_accounts', color: 'bg-green-600' },
    { id: Role.MEMBRO, label: 'Membro Steck', desc: 'Acesso básico a tarefas e drive', icon: 'person', color: 'bg-gray-600' },
    { id: Role.PARCEIRO, label: 'Parceiro Steck', desc: 'Acesso restrito ao drive', icon: 'handshake', color: 'bg-orange-500' },
  ];

  return (
    <div className="min-h-screen w-full flex overflow-hidden bg-white dark:bg-gray-900">
      {/* Left Side: Visual / Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-neutral-900">
        <div className="absolute inset-0 w-full h-full bg-cover bg-center opacity-60 transition-[background-image] duration-1000" style={{ backgroundImage: `url("${settings.bgUrl}")` }}></div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/40"></div>
        <div className="relative z-10 flex flex-col justify-between w-full h-full p-12 text-white">
          <div className="flex items-center gap-4">
            {settings.logoLight ? (
              <img src={settings.logoLight} alt="Logo" className="h-12 object-contain animate-in fade-in zoom-in duration-500" />
            ) : (
              <>
                <div className="size-10 bg-primary rounded-lg flex items-center justify-center shadow-lg shadow-primary/30">
                  <span className="material-symbols-outlined text-white">bolt</span>
                </div>
                <h2 className="text-2xl font-bold tracking-tight">Steck Gestão</h2>
              </>
            )}
          </div>
          <div className="max-w-md animate-in fade-in slide-in-from-left-4 duration-700">
            <h1 className="text-4xl font-black leading-tight tracking-tight mb-4 text-shadow-sm">
              {settings.title}
            </h1>
            <p className="text-lg text-gray-300 leading-relaxed text-shadow-sm">
              {settings.subtitle}
            </p>
          </div>
          <div className="flex gap-2 text-sm text-gray-400">
            <span>© 2024 Steck</span>
            <span>•</span>
            <a href="#" className="hover:text-white transition-colors">Política de Privacidade</a>
          </div>
        </div>
      </div>

      {/* Right Side: Form & Simulation */}
      <div className="flex w-full lg:w-1/2 items-center justify-center p-6 sm:p-12 relative bg-white dark:bg-gray-900 transition-colors overflow-y-auto">
        <div className="w-full max-w-[480px] flex flex-col gap-10 py-10">

          <div className="flex flex-col gap-2">
            <h3 className="text-3xl font-bold leading-tight tracking-tight text-gray-900 dark:text-white">
              Entrar no sistema
            </h3>
            <p className="text-base text-gray-500 dark:text-gray-400">
              Utilize o formulário ou escolha um perfil para simulação.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-900 dark:text-gray-300" htmlFor="email">E-mail Corporativo</label>
              <div className="relative flex items-center">
                <input
                  id="email"
                  type="email"
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 h-12 px-4 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                  placeholder="exemplo@steck.com.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <span className="material-symbols-outlined absolute right-4 text-gray-400 pointer-events-none text-xl">mail</span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-900 dark:text-gray-300" htmlFor="password">Senha</label>
              <div className="relative flex items-center">
                <input
                  id="password"
                  type="password"
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-gray-500 h-12 px-4 pr-12 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                  placeholder="********"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button type="button" className="absolute right-0 top-0 bottom-0 px-4 flex items-center justify-center text-gray-400 hover:text-primary transition-colors cursor-pointer">
                  <span className="material-symbols-outlined text-xl">visibility_off</span>
                </button>
              </div>
            </div>

            <button disabled={loading} type="submit" className="flex w-full items-center justify-center rounded-lg h-12 px-5 bg-primary hover:bg-primary-hover disabled:opacity-70 disabled:cursor-not-allowed text-white text-base font-bold transition-all shadow-md shadow-primary/20 mt-2">
              {loading ? 'Entrando...' : 'Acessar Conta'}
            </button>

            <div className="text-center mt-2">
              <span className="text-sm text-gray-500 dark:text-gray-400">Ainda não tem conta? </span>
              <button
                type="button"
                onClick={onRegisterClick}
                className="text-sm font-bold text-primary hover:underline outline-none"
              >
                Solicite acesso
              </button>
            </div>
          </form>

          {/* SIMULATION SECTION */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="h-px bg-gray-200 dark:bg-gray-800 flex-1"></div>
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Simular Acessos</span>
              <div className="h-px bg-gray-200 dark:bg-gray-800 flex-1"></div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {simulationRoles.map(role => (
                <button
                  key={role.id}
                  onClick={() => onLogin(role.id)}
                  className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 dark:border-gray-800 hover:border-primary/50 dark:hover:border-primary/50 hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-all text-left group"
                >
                  <div className={`size-12 rounded-xl ${role.color} text-white flex items-center justify-center shadow-md group-hover:scale-110 transition-transform`}>
                    <span className="material-symbols-outlined">{role.icon}</span>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-gray-900 dark:text-white text-sm">{role.label}</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{role.desc}</p>
                  </div>
                  <span className="material-symbols-outlined text-gray-300 dark:text-gray-700 group-hover:text-primary transition-colors">arrow_forward_ios</span>
                </button>
              ))}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Login;