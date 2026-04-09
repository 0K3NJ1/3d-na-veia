import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import {
    Users,
    Shield,
    ShieldAlert,
    Trash2,
    UserPlus,
    Search,
    RefreshCw,
    CheckCircle2,
    XCircle,
    Mail,
    Calendar,
    ArrowUpCircle,
    ArrowDownCircle
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || '';

export default function AdminPage() {
    const { user: currentUser } = useAuth();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [actionLoading, setActionLoading] = useState(null); // ID of user being updated

    useEffect(() => {
        fetchUsers();
    }, []);

    async function fetchUsers() {
        setLoading(true);
        setError('');
        try {
            const res = await axios.get(`${API_URL}/api/admin`, { withCredentials: true });
            setUsers(res.data);
        } catch (err) {
            setError('Erro ao carregar usuários. Verifique se você tem permissão de administrador.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    async function toggleRole(userId, currentRole) {
        const newRole = currentRole === 'admin' ? 'user' : 'admin';
        if (!confirm(`Tem certeza que deseja alterar o nível de acesso para ${newRole}?`)) return;

        setActionLoading(userId);
        try {
            await axios.put(`${API_URL}/api/admin/${userId}/role`, { role: newRole }, { withCredentials: true });
            setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
        } catch (err) {
            alert(err.response?.data?.error || 'Erro ao alterar role.');
        } finally {
            setActionLoading(null);
        }
    }

    async function deleteUser(userId) {
        if (!confirm('TEM CERTEZA? Esta ação não pode ser desfeita e removerá todos os dados do usuário.')) return;

        setActionLoading(userId);
        try {
            await axios.delete(`${API_URL}/api/admin/${userId}`, { withCredentials: true });
            setUsers(users.filter(u => u.id !== userId));
        } catch (err) {
            alert(err.response?.data?.error || 'Erro ao deletar usuário.');
        } finally {
            setActionLoading(null);
        }
    }

    const filteredUsers = users.filter(u =>
        u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                        <Shield className="w-8 h-8 text-neon-cyan glow-cyan" />
                        Painel <span className="text-neon-cyan">Administrativo</span>
                    </h1>
                    <p className="text-gray-400 mt-1">Gerenciamento central de usuários e permissões</p>
                </div>

                <div className="flex items-center gap-3">
                    <button
                        onClick={fetchUsers}
                        className="p-2.5 rounded-xl bg-bg-secondary border border-gray-800 text-gray-400 hover:text-neon-cyan hover:border-neon-cyan/50 transition-all active:scale-95"
                        title="Atualizar lista"
                    >
                        <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                </div>
            </div>

            {/* Stats Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="glass-card p-4 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-neon-cyan/10 flex items-center justify-center">
                        <Users className="w-6 h-6 text-neon-cyan" />
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 uppercase font-semibold">Total de Usuários</p>
                        <p className="text-2xl font-bold text-white">{users.length}</p>
                    </div>
                </div>
                <div className="glass-card-purple p-4 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-neon-purple/10 flex items-center justify-center">
                        <Shield className="w-6 h-6 text-neon-purple" />
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 uppercase font-semibold">Administradores</p>
                        <p className="text-2xl font-bold text-white">{users.filter(u => u.role === 'admin').length}</p>
                    </div>
                </div>
                <div className="glass-card-green p-4 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-neon-green/10 flex items-center justify-center">
                        <Calendar className="w-6 h-6 text-neon-green" />
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 uppercase font-semibold">Novos (Hoje)</p>
                        <p className="text-2xl font-bold text-white">
                            {users.filter(u => new Date(u.created_at).toDateString() === new Date().toDateString()).length}
                        </p>
                    </div>
                </div>
            </div>

            {/* Search and Filters */}
            <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                    type="text"
                    placeholder="Buscar usuários por nome ou email..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="neon-input pl-12"
                />
            </div>

            {/* Users Table */}
            <div className="glass-card overflow-hidden">
                {loading ? (
                    <div className="py-20 flex flex-col items-center gap-4">
                        <div className="w-12 h-12 border-4 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin" />
                        <p className="text-gray-400">Carregando usuários...</p>
                    </div>
                ) : error ? (
                    <div className="py-20 flex flex-col items-center gap-4 text-center px-4">
                        <ShieldAlert className="w-12 h-12 text-neon-red opacity-50" />
                        <p className="text-red-400">{error}</p>
                        <button onClick={fetchUsers} className="text-neon-cyan underline text-sm">Tentar novamente</button>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-bg-secondary border-b border-gray-800">
                                <tr>
                                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Usuário</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Acesso</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Plano</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Data de Cadastro</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {filteredUsers.map((u) => (
                                    <tr key={u.id} className="hover:bg-white/[0.02] transition-colors group">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-neon-cyan/10 flex items-center justify-center text-neon-cyan font-bold border border-neon-cyan/20">
                                                    {(u.name || u.email || 'U')[0].toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-medium text-white">{u.name || 'Sem nome'}</p>
                                                    <p className="text-xs text-gray-500 flex items-center gap-1">
                                                        <Mail className="w-3 h-3" />
                                                        {u.email}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${u.role === 'admin'
                                                    ? 'bg-neon-purple/20 text-neon-purple border border-neon-purple/30'
                                                    : 'bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20'
                                                }`}>
                                                {u.role === 'admin' ? <Shield className="w-3 h-3" /> : <Users className="w-3 h-3" />}
                                                {u.role}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-sm text-gray-300 capitalize">{u.plan}</span>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500">
                                            {new Date(u.created_at).toLocaleDateString('pt-BR')}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                {parseInt(u.id) !== currentUser.id && (
                                                    <>
                                                        <button
                                                            onClick={() => toggleRole(u.id, u.role)}
                                                            disabled={actionLoading === u.id}
                                                            className={`p-2 rounded-lg transition-all ${u.role === 'admin'
                                                                    ? 'text-neon-cyan hover:bg-neon-cyan/10'
                                                                    : 'text-neon-purple hover:bg-neon-purple/10'
                                                                }`}
                                                            title={u.role === 'admin' ? 'Rebaixar para Usuário' : 'Promover a Admin'}
                                                        >
                                                            {u.role === 'admin' ? <ArrowDownCircle className="w-5 h-5" /> : <ArrowUpCircle className="w-5 h-5" />}
                                                        </button>
                                                        <button
                                                            onClick={() => deleteUser(u.id)}
                                                            disabled={actionLoading === u.id}
                                                            className="p-2 rounded-lg text-neon-red hover:bg-red-500/10 transition-all"
                                                            title="Excluir Usuário"
                                                        >
                                                            <Trash2 className="w-5 h-5" />
                                                        </button>
                                                    </>
                                                )}
                                                {parseInt(u.id) === currentUser.id && (
                                                    <span className="text-xs text-neon-cyan font-medium px-2 py-1 bg-neon-cyan/10 rounded border border-neon-cyan/20">Você</span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                {filteredUsers.length === 0 && (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-10 text-center text-gray-500 italic">
                                            Nenhum usuário encontrado para "{searchTerm}"
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
