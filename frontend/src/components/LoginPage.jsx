import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Mail, Lock, User, Eye, EyeOff } from 'lucide-react';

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
        <div className="min-h-screen bg-background flex items-center justify-center relative overflow-hidden">
            {/* Animated grid background */}
            <div className="absolute inset-0 animated-grid opacity-60" />

            {/* Radial gradient overlay */}
            <div className="absolute inset-0" style={{
                background: 'radial-gradient(ellipse at center, rgba(14,211,207,0.08) 0%, transparent 70%)'
            }} />

            {/* Floating particles */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                {[...Array(20)].map((_, i) => (
                    <div
                        key={i}
                        className="absolute rounded-full bg-primary/20"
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
                <div className="surface-high p-8 border border-outline-variant/30 rounded-3xl text-center space-y-6">
                    {/* Logo */}
                    <div className="flex flex-col items-center gap-3">
                        <div className="w-64 h-64 flex items-center justify-center p-2 mt-2">
                            <img src="/logo.png" alt="3D Na Veia Logo" className="w-full h-full object-contain filter drop-shadow-[0_0_12px_rgba(14,211,207,0.6)]" />
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold text-on-background display-font tracking-tight">
                                3D <span className="text-primary glow-cyan">NA VEIA</span>
                            </h1>
                            <p className="text-outline-variant text-sm mt-1">
                                Gestão financeira inteligente para impressão 3D
                            </p>
                        </div>
                    </div>

                    {/* Tab toggle */}
                    <div className="flex bg-surface-low rounded-xl p-1 border border-outline-variant/20">
                        <button
                            onClick={() => { setMode('login'); setError(''); }}
                            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 cursor-pointer ${mode === 'login'
                                ? 'bg-primary text-background shadow-md'
                                : 'text-outline-variant hover:text-on-background'
                                }`}
                        >
                            Entrar
                        </button>
                        <button
                            onClick={() => { setMode('register'); setError(''); }}
                            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 cursor-pointer ${mode === 'register'
                                ? 'bg-primary text-background shadow-md'
                                : 'text-outline-variant hover:text-on-background'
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
                                <label className="text-xs text-outline-variant mb-1.5 block">Nome</label>
                                <div className="relative">
                                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-outline-variant" />
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Seu nome"
                                        className="w-full bg-surface-low border border-outline-variant/50 rounded-xl pl-11 pr-4 py-2.5 text-on-background focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono"
                                        id="register-name-input"
                                    />
                                </div>
                            </div>
                        )}

                        <div>
                            <label className="text-xs text-outline-variant mb-1.5 block">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-outline-variant" />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="seu@email.com"
                                    className="w-full bg-surface-low border border-outline-variant/50 rounded-xl pl-11 pr-4 py-2.5 text-on-background focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono"
                                    required
                                    id="email-input"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="text-xs text-outline-variant mb-1.5 block">Senha</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-outline-variant" />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder={mode === 'register' ? 'Mínimo 6 caracteres' : 'Sua senha'}
                                    className="w-full bg-surface-low border border-outline-variant/50 rounded-xl pl-11 pr-11 py-2.5 text-on-background focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono"
                                    required
                                    minLength={mode === 'register' ? 6 : undefined}
                                    id="password-input"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-outline-variant hover:text-on-background transition-colors cursor-pointer"
                                >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="btn-primary w-full flex flex-row items-center justify-center gap-2 mt-4 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            id="auth-submit-btn"
                        >
                            {loading ? (
                                <div className="w-5 h-5 border-2 border-background/30 border-t-background rounded-full animate-spin" />
                            ) : (
                                mode === 'register' ? '🚀 Criar Conta' : '🔑 Entrar'
                            )}
                        </button>
                    </form>

                    <p className="text-outline-variant text-xs">
                        {mode === 'login'
                            ? 'Não tem uma conta? Clique em "Criar Conta" acima.'
                            : 'Já tem uma conta? Clique em "Entrar" acima.'}
                    </p>
                </div>
            </div>
        </div>
    );
}
