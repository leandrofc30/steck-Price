import React, { useState } from 'react';
import { supabase } from '../services/supabase';

interface RegisterProps {
    onBackToLogin: () => void;
}

const Register: React.FC<RegisterProps> = ({ onBackToLogin }) => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: name,
                    }
                }
            });

            if (error) {
                alert('Erro ao criar conta: ' + error.message);
            } else {
                setSuccess(true);
            }
        } catch (err) {
            console.error(err);
            alert('Erro inesperado.');
        } finally {
            setLoading(false);
        }
    };

    if (success) {
        return (
            <div className="min-h-screen w-full flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-6">
                <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 text-center animate-in fade-in zoom-in duration-300">
                    <div className="size-16 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center mx-auto mb-6">
                        <span className="material-symbols-outlined text-3xl">check_circle</span>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Solicitação Enviada!</h2>
                    <p className="text-gray-500 dark:text-gray-400 mb-8">
                        Seu cadastro foi realizado com sucesso e está <strong>pendente de aprovação</strong>.
                        <br /><br />
                        Notifique o administrador do sistema para liberar seu acesso.
                    </p>
                    <button
                        onClick={onBackToLogin}
                        className="w-full py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary-hover transition-colors"
                    >
                        Voltar para Login
                    </button>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen w-full flex overflow-hidden bg-white dark:bg-gray-900">
            {/* Left Side: Visual (Reused from Login) */}
            <div className="hidden lg:flex lg:w-1/2 relative bg-neutral-900">
                <div className="absolute inset-0 w-full h-full bg-cover bg-center opacity-60" style={{ backgroundImage: 'url("https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80")' }}></div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/40"></div>
                <div className="relative z-10 flex flex-col justify-between w-full h-full p-12 text-white">
                    <div className="flex items-center gap-4">
                        <div className="size-10 bg-primary rounded-lg flex items-center justify-center shadow-lg shadow-primary/30">
                            <span className="material-symbols-outlined text-white">bolt</span>
                        </div>
                        <h2 className="text-2xl font-bold tracking-tight">Steck Gestão</h2>
                    </div>
                    <div className="max-w-md">
                        <h1 className="text-4xl font-black leading-tight tracking-tight mb-4">
                            Junte-se ao time de inovação.
                        </h1>
                        <p className="text-lg text-gray-300 leading-relaxed">
                            Crie sua conta para acessar ferramentas exclusivas de gestão e acompanhamento de mercado.
                        </p>
                    </div>
                    <div className="flex gap-2 text-sm text-gray-400">
                        <span>© 2024 Steck</span>
                    </div>
                </div>
            </div>

            {/* Right Side: Form */}
            <div className="flex w-full lg:w-1/2 items-center justify-center p-6 sm:p-12 relative bg-white dark:bg-gray-900 overflow-y-auto">
                <div className="w-full max-w-[480px] flex flex-col gap-8 py-10">

                    <button onClick={onBackToLogin} className="flex items-center gap-2 text-gray-500 hover:text-primary transition-colors text-sm font-bold self-start">
                        <span className="material-symbols-outlined text-lg">arrow_back</span>
                        Voltar ao Login
                    </button>

                    <div className="flex flex-col gap-2">
                        <h3 className="text-3xl font-bold leading-tight tracking-tight text-gray-900 dark:text-white">
                            Solicitar Acesso
                        </h3>
                        <p className="text-base text-gray-500 dark:text-gray-400">
                            Preencha seus dados para criar um perfil de acesso.
                        </p>
                    </div>

                    <form onSubmit={handleRegister} className="flex flex-col gap-5">
                        <div className="flex flex-col gap-2">
                            <label className="text-sm font-medium text-gray-900 dark:text-gray-300" htmlFor="name">Nome Completo</label>
                            <div className="relative flex items-center">
                                <input
                                    id="name"
                                    type="text"
                                    required
                                    className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 h-12 px-4 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                    placeholder="Seu nome"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                />
                                <span className="material-symbols-outlined absolute right-4 text-gray-400 pointer-events-none text-xl">person</span>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <label className="text-sm font-medium text-gray-900 dark:text-gray-300" htmlFor="email">E-mail Corporativo</label>
                            <div className="relative flex items-center">
                                <input
                                    id="email"
                                    type="email"
                                    required
                                    className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 h-12 px-4 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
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
                                    required
                                    className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 h-12 px-4 pr-12 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                                    placeholder="Crie uma senha forte"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                            </div>
                            <p className="text-xs text-gray-500">Mínimo de 6 caracteres.</p>
                        </div>

                        <button disabled={loading} type="submit" className="flex w-full items-center justify-center rounded-lg h-12 px-5 bg-primary hover:bg-primary-hover disabled:opacity-70 disabled:cursor-not-allowed text-white text-base font-bold transition-all shadow-md shadow-primary/20 mt-2">
                            {loading ? 'Enviando...' : 'Criar Conta'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Register;
