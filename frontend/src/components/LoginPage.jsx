import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Printer, Mail, Lock, User, Eye, EyeOff } from 'lucide-react';

export default function LoginPage() {
    const { login, register, user } = useAuth();
    const navigate = useNavigate();
    const [mode, setMode] = useState('login'); // 'login' or 'register'
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    if (user) {
        navigate('/dashboard');
        return null;
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (mode === 'register') {
                await register(email, password, name);
            } else {
                await login(email, password);
            }
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.error || 'Erro ao processar. Tente novamente.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen bg-bg-primary flex items-center justify-center relative overflow-hidden">
            {/* Animated grid background */}
            <div className="absolute inset-0 animated-grid opacity-60" />

            {/* Radial gradient overlay */}
            <div className="absolute inset-0" style={{
                background: 'radial-gradient(ellipse at center, rgba(0,229,255,0.08) 0%, transparent 70%)'
            }} />

            {/* Floating particles */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                {[...Array(20)].map((_, i) => (
                    <div
                        key={i}
                        className="absolute rounded-full bg-neon-cyan/20"
                        style={{
                            width: `${Math.random() * 4 + 2}px`,
                            height: `${Math.random() * 4 + 2}px`,
                            left: `${Math.random() * 100}%`,
                            top: `${Math.random() * 100}%`,
                            animation: `float ${Math.random() * 6 + 4}s ease-in-out infinite`,
                            animationDelay: `${Math.random() * 4}s`,
                        }}
                    />
                ))}
            </div>

            {/* Login card */}
            <div className="relative z-10 w-full max-w-md mx-4">
                <div className="glass-card text-center space-y-6">
                    {/* Logo */}
                    <div className="flex flex-col items-center gap-3">
                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center shadow-neon-cyan">
                            <Printer className="w-10 h-10 text-white" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold text-white">
                                3D <span className="text-neon-cyan glow-cyan">NA VEIA</span>
                            </h1>
                            <p className="text-gray-400 text-sm mt-1">
                                Gestão financeira inteligente para impressão 3D
                            </p>
                        </div>
                    </div>

                    {/* Tab toggle */}
                    <div className="flex bg-bg-secondary rounded-xl p-1">
                        <button
                            onClick={() => { setMode('login'); setError(''); }}
                            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${mode === 'login'
                                ? 'bg-neon-cyan text-bg-primary'
                                : 'text-gray-400 hover:text-white'
                                }`}
                        >
                            Entrar
                        </button>
                        <button
                            onClick={() => { setMode('register'); setError(''); }}
                            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${mode === 'register'
                                ? 'bg-neon-cyan text-bg-primary'
                                : 'text-gray-400 hover:text-white'
                                }`}
                        >
                            Criar Conta
                        </button>
                    </div>

                    {/* Error message */}
                    {error && (
                        <div className="bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 text-red-400 text-sm">
                            {error}
                        </div>
                    )}

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-4 text-left">
                        {mode === 'register' && (
                            <div>
                                <label className="text-xs text-gray-500 mb-1.5 block">Nome</label>
                                <div className="relative">
                                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Seu nome"
                                        className="neon-input pl-11"
                                        id="register-name-input"
                                    />
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="text-xs text-gray-500 mb-1.5 block">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="seu@email.com"
                                    className="neon-input pl-11"
                                    required
                                    id="email-input"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="text-xs text-gray-500 mb-1.5 block">Senha</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder={mode === 'register' ? 'Mínimo 6 caracteres' : 'Sua senha'}
                                    className="neon-input pl-11 pr-11"
                                    required
                                    minLength={mode === 'register' ? 6 : undefined}
                                    id="password-input"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
                                >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="neon-btn w-full flex items-center justify-center gap-2 mt-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            id="auth-submit-btn"
                        >
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-bg-primary/30 border-t-bg-primary rounded-full animate-spin" />
                            ) : (
                                mode === 'register' ? '🚀 Criar Conta' : '🔑 Entrar'
                            )}
                        </button>
                    </form>

                    <p className="text-gray-500 text-xs">
                        {mode === 'login'
                            ? 'Não tem uma conta? Clique em "Criar Conta" acima.'
                            : 'Já tem uma conta? Clique em "Entrar" acima.'}
                    </p>
                </div>
            </div>
        </div>
    );
}
