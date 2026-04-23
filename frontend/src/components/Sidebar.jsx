import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
    LayoutDashboard,
    Calculator,
    TrendingUp,
    Tag,
    Megaphone,
    Youtube,
    HelpCircle,
    LogOut,
    Shield,
    Box
} from 'lucide-react';

const menuItems = [
    { icon: LayoutDashboard, label: 'Painel', path: '/dashboard' },
    { icon: Box, label: 'Produtos', path: '/products' },
    { icon: Calculator, label: 'Calculadora', path: '/calculator' },
];

const bottomLinks = [
    { icon: HelpCircle, label: 'Suporte', href: '#' },
];

export default function Sidebar() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, logout } = useAuth();

    const allowedMenuItems = [...menuItems];
    if (user?.role === 'admin') {
        allowedMenuItems.push({ icon: Shield, label: 'Admin', path: '/admin' });
    }

    return (
        <aside className="fixed left-0 top-0 h-screen w-64 bg-surface-low/80 backdrop-blur-[20px] shadow-[inset_1px_1px_0_rgba(0,229,255,0.1)] flex flex-col z-50">
            {/* Logo */}
            <div className="p-8 flex items-center gap-3">
                <div className="w-20 h-20 flex-shrink-0 flex items-center justify-center -ml-2">
                    <img src="/logo.png" alt="3D Na Veia Logo" className="w-full h-full object-contain hover:scale-110 transition-transform duration-300 drop-shadow-[0_0_8px_rgba(14,211,207,0.4)]" />
                </div>
                <div className="display-font tracking-tight">
                    <span className="text-xl font-bold text-on-background">3D </span>
                    <span className="text-xl font-bold gradient-text-cyan glow-cyan">NA VEIA</span>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-4 py-4 space-y-2">
                {allowedMenuItems.map((item) => {
                    const isActive = location.pathname.startsWith(item.path);
                    const Icon = item.icon;
                    return (
                        <button
                            key={item.label}
                            onClick={() => item.path !== '#' && navigate(item.path)}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 cursor-pointer ${isActive
                                ? 'bg-secondary/10 border-l-2 border-secondary text-on-background shadow-[inset_0_0_20px_rgba(233,102,255,0.05)]'
                                : 'text-outline-variant hover:text-on-background hover:bg-surface-high/50 border-l-2 border-transparent'
                                }`}
                        >
                            <Icon className={`w-5 h-5 ${isActive ? 'text-secondary' : ''}`} />
                            <span className={isActive ? 'font-semibold' : ''}>{item.label}</span>
                        </button>
                    );
                })}
            </nav>

            {/* Bottom section */}
            <div className="px-4 py-6 space-y-2">
                {bottomLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                        <a
                            key={item.label}
                            href={item.href}
                            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-outline-variant hover:text-on-background hover:bg-surface-high/50 transition-all duration-300 cursor-pointer"
                        >
                            <Icon className="w-5 h-5" />
                            <span>{item.label}</span>
                        </a>
                    );
                })}

                <button
                    onClick={logout}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-outline-variant hover:text-neon-red hover:bg-neon-red/10 transition-all duration-300 cursor-pointer"
                >
                    <LogOut className="w-5 h-5" />
                    <span>Sair</span>
                </button>

                {/* User info */}
                {user && (
                    <div className="flex items-center gap-3 px-4 py-4 mt-4 rounded-xl bg-surface-high/50 border border-primary/5 shadow-inner">
                        {user.avatar ? (
                            <img src={user.avatar} alt="" className="w-9 h-9 rounded-full ring-2 ring-primary/20" />
                        ) : (
                            <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-primary text-sm font-bold ring-1 ring-primary/30 shadow-ambient-primary">
                                {(user.name || 'U')[0].toUpperCase()}
                            </div>
                        )}
                        <div className="flex-1 min-w-0">
                            <p className="text-sm text-on-background font-medium truncate">{user.name || 'User'}</p>
                            <p className="text-xs text-outline-variant truncate">{user.email}</p>
                        </div>
                    </div>
                )}
            </div>
        </aside>
    );
}
