import React, { useEffect, useState } from 'react';
import { supabase } from '../services/supabase';
import { Role } from '../types';

interface UserProfile {
  id: string;
  full_name: string;
  role: string;
  status: string;
  avatar_url?: string;
  email?: string; // Optional since it might not be in profiles table yet
}

const Users: React.FC = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Edit State
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editForm, setEditForm] = useState({ role: '', status: '' });

  // Create User State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'membro',
    status: 'Ativo'
  });
  const [creating, setCreating] = useState(false);
  const [createMessage, setCreateMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
    setCreateMessage(null);
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      // Fetch from public profiles table
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('full_name', { ascending: true });

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error('Erro ao buscar usuários:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleEditClick = (user: UserProfile) => {
    setEditingUser(user);
    setEditForm({ role: user.role, status: user.status || 'Pendente' });
  };

  const handleSaveEdit = async () => {
    if (!editingUser) return;

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: editForm.role, status: editForm.status })
        .eq('id', editingUser.id);

      if (error) throw error;

      // Refresh local state
      setUsers(users.map(u => u.id === editingUser.id ? { ...u, ...editForm } : u));
      setEditingUser(null);
    } catch (error) {
      alert('Erro ao atualizar usuário: ' + error.message);
    }
  };

  const deleteUser = async (id: string) => {
    if (!confirm('Tem certeza? Isso apenas removerá o perfil visual, o login ainda pode existir.')) return;
    // Note: Deleting from auth.users requires Admin API. Deleting from profiles is just visual cleanup.
    // Ideally we just mark as "Blocked".

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ status: 'Bloqueado' })
        .eq('id', id);

      if (error) throw error;
      setUsers(users.map(u => u.id === id ? { ...u, status: 'Bloqueado' } : u));

    } catch (err) {
      alert('Erro ao bloquear: ' + err.message);
    }
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);

    try {
      // 1. Create in Auth (Sends confirmation email)
      const { data, error } = await supabase.auth.signUp({
        email: createForm.email.trim(),
        password: createForm.password.trim(),
        options: {
          data: {
            full_name: createForm.name.trim()
          }
        }
      });

      if (error) throw error;

      // 2. If successful, Update Profile with correct Role/Status immediately
      if (data.user) {
        // Wait a tiny bit for the Trigger to run first, or just upsert
        // Actually upsert is safer.
        await new Promise(r => setTimeout(r, 1000)); // Simples delay para garantir que a trigger rolou

        const { error: profileError } = await supabase
          .from('profiles')
          .update({
            role: createForm.role,
            status: createForm.status
          })
          .eq('id', data.user.id);

        if (profileError) {
          console.warn('Erro ao atualizar perfil inicial:', profileError);
        }

        setCreateMessage({ type: 'success', text: `Usuário criado com sucesso! E-mail de confirmação enviado para ${createForm.email}.` });
        fetchUsers();
        // Reset form but keep success message visible
        setCreateForm({ name: '', email: '', password: '', role: 'membro', status: 'Ativo' });
      }

    } catch (err) {
      setCreateMessage({ type: 'error', text: err.message || 'Erro ao criar usuário.' });
    } finally {
      setCreating(false);
    }
  };

  const filteredUsers = users.filter(user =>
    user.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    user.role?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Usuários do Sistema</h1>
          <p className="text-gray-500 dark:text-gray-400 font-medium">Gerencie aprovações e permissões de acesso.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchUsers}
            className="flex items-center gap-2 px-4 py-2.5 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl text-sm font-bold hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">refresh</span>
          </button>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-hover shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">person_add</span> Novo Usuário
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-gray-900 p-2 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft flex flex-col md:flex-row gap-2">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">search</span>
          <input
            type="text"
            placeholder="Buscar por nome..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 rounded-xl border-none bg-transparent text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-primary/20 outline-none transition-all"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-soft overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50/50 dark:bg-gray-800/50 border-b border-gray-100 dark:border-gray-800">
              <th className="py-5 px-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Usuário</th>
              <th className="py-5 px-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Função</th>
              <th className="py-5 px-6 text-xs font-bold text-gray-400 uppercase tracking-widest">Status</th>
              <th className="py-5 px-6 text-xs font-bold text-gray-400 uppercase tracking-widest text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50 dark:divide-gray-800">
            {loading ? (
              <tr><td colSpan={4} className="p-8 text-center text-gray-500">Carregando usuários...</td></tr>
            ) : filteredUsers.length === 0 ? (
              <tr><td colSpan={4} className="p-8 text-center text-gray-500">Nenhum usuário encontrado.</td></tr>
            ) : (
              filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors group">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-4">
                      <div className="size-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-black flex items-center justify-center shadow-md text-sm">
                        {user.full_name?.charAt(0) || '?'}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-primary transition-colors">{user.full_name || 'Sem Nome'}</div>
                        <div className="text-xs text-gray-400 font-medium">ID: {user.id.slice(0, 8)}...</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border capitalize ${user.role === 'super_admin' ? 'bg-red-50 text-red-600 border-red-100' :
                      user.role === 'admin' ? 'bg-blue-50 text-blue-600 border-blue-100' :
                        'bg-gray-50 text-gray-600 border-gray-200'
                      }`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border ${user.status === 'Ativo' ? 'bg-green-50 text-green-700 border-green-100' :
                      user.status === 'Pendente' ? 'bg-yellow-50 text-yellow-700 border-yellow-100' :
                        'bg-red-50 text-red-700 border-red-100'
                      }`}>
                      <div className={`size-1.5 rounded-full ${user.status === 'Ativo' ? 'bg-green-500' : user.status === 'Pendente' ? 'bg-yellow-500' : 'bg-red-500'}`}></div>
                      <span className="text-xs font-bold">{user.status}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-100">
                      <button onClick={() => handleEditClick(user)} className="size-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-primary hover:bg-primary/5 transition-colors" title="Editar Permissões">
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                      <button onClick={() => deleteUser(user.id)} className="size-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Bloquear Acesso">
                        <span className="material-symbols-outlined text-[18px]">block</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ADMIN EDIT MODAL */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Gerenciar Usuário</h3>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">Nome</label>
                <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-gray-900 dark:text-white font-medium">
                  {editingUser.full_name}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">Função (Role)</label>
                <select
                  value={editForm.role}
                  onChange={e => setEditForm({ ...editForm, role: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="membro">Membro</option>
                  <option value="gestor">Gestor</option>
                  <option value="admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                  <option value="parceiro">Parceiro</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">Status</label>
                <select
                  value={editForm.status}
                  onChange={e => setEditForm({ ...editForm, status: e.target.value })}
                  className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="Pendente">Pendente (Bloqueado)</option>
                  <option value="Ativo">Ativo (Liberado)</option>
                  <option value="Bloqueado">Bloqueado (Banido)</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button onClick={() => setEditingUser(null)} className="flex-1 py-3 text-gray-600 font-bold hover:bg-gray-100 rounded-xl transition-colors">
                Cancelar
              </button>
              <button onClick={handleSaveEdit} className="flex-1 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-hover shadow-lg shadow-primary/20 transition-all">
                Salvar Alterações
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE USER MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto transition-all">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Criar Novo Usuário</h3>
              <button onClick={closeCreateModal} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {createMessage?.type === 'success' ? (
              <div className="flex flex-col items-center justify-center py-8 text-center animate-in fade-in zoom-in duration-300">
                <div className="size-16 bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 rounded-full flex items-center justify-center mb-4">
                  <span className="material-symbols-outlined text-3xl">check_circle</span>
                </div>
                <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Sucesso!</h4>
                <p className="text-gray-500 dark:text-gray-400 mb-6">{createMessage.text}</p>
                <button onClick={closeCreateModal} className="w-full py-3 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white rounded-xl font-bold hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
                  Fechar
                </button>
                <button onClick={() => setCreateMessage(null)} className="mt-4 text-sm text-primary font-bold hover:underline">
                  Criar outro usuário
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreateUser} className="space-y-4">
                {createMessage?.type === 'error' && (
                  <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900 text-red-600 dark:text-red-400 text-sm rounded-lg flex items-center gap-2 animate-in slide-in-from-top-2">
                    <span className="material-symbols-outlined text-lg">error</span>
                    {createMessage.text}
                  </div>
                )}

                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">Nome Completo</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Novo Membro"
                    value={createForm.name}
                    onChange={e => setCreateForm({ ...createForm, name: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">E-mail</label>
                  <input
                    type="email"
                    required
                    placeholder="colaborador@steck.com.br"
                    value={createForm.email}
                    onChange={e => setCreateForm({ ...createForm, email: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">Senha Inicial</label>
                  <input
                    type="password"
                    required
                    placeholder="Mínimo 6 caracteres"
                    value={createForm.password}
                    onChange={e => setCreateForm({ ...createForm, password: e.target.value })}
                    className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">Função</label>
                    <select
                      value={createForm.role}
                      onChange={e => setCreateForm({ ...createForm, role: e.target.value })}
                      className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="membro">Membro</option>
                      <option value="gestor">Gestor</option>
                      <option value="admin">Admin</option>
                      <option value="super_admin">Super Admin</option>
                      <option value="parceiro">Parceiro</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1 block">Status</label>
                    <select
                      value={createForm.status}
                      onChange={e => setCreateForm({ ...createForm, status: e.target.value })}
                      className="w-full p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="Ativo">Ativo (Liberado)</option>
                      <option value="Pendente">Pendente</option>
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 mt-8 pt-4">
                  <button type="button" onClick={closeCreateModal} className="flex-1 py-3 text-gray-600 font-bold hover:bg-gray-100 rounded-xl transition-colors">
                    Cancelar
                  </button>
                  <button disabled={creating} type="submit" className="flex-1 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-hover shadow-lg shadow-primary/20 transition-all disabled:opacity-70">
                    {creating ? 'Criando...' : 'Criar Usuário'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default Users;
