import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
    LayoutDashboard,
    Calculator,
    TrendingUp,
    Tag,
    Megaphone,
    Printer,
    Youtube,
    HelpCircle,
    LogOut,
    Shield
} from 'lucide-react';

const menuItems = [
    { icon: Calculator, label: 'Calculadora', path: '/calculator' },
    { icon: LayoutDashboard, label: 'Painel', path: '/dashboard' },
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
        <aside className="fixed left-0 top-0 h-screen w-64 bg-bg-secondary border-r border-neon-cyan/30 flex flex-col z-50">
            {/* Logo */}
            <div className="p-6 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center">
                    <Printer className="w-5 h-5 text-white" />
                </div>
                <div>
                    <span className="text-lg font-bold text-white">3D </span>
                    <span className="text-lg font-bold text-neon-cyan">NA VEIA</span>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-3 py-4 space-y-1">
                {allowedMenuItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    const Icon = item.icon;
                    return (
                        <button
                            key={item.label}
                            onClick={() => item.path !== '#' && navigate(item.path)}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${isActive
                                ? 'bg-neon-cyan/10 border-l-2 border-neon-cyan text-neon-cyan'
                                : 'text-gray-400 hover:text-white hover:bg-white/5 border-l-2 border-transparent'
                                }`}
                        >
                            <Icon className="w-5 h-5" />
                            <span>{item.label}</span>
                        </button>
                    );
                })}
            </nav>

            {/* Bottom section */}
            <div className="px-3 py-4 border-t border-gray-800 space-y-1">
                {bottomLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                        <a
                            key={item.label}
                            href={item.href}
                            className="flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-all duration-200"
                        >
                            <Icon className="w-5 h-5" />
                            <span>{item.label}</span>
                        </a>
                    );
                })}

                <button
                    onClick={logout}
                    className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm text-gray-400 hover:text-neon-red hover:bg-red-500/5 transition-all duration-200"
                >
                    <LogOut className="w-5 h-5" />
                    <span>Sair</span>
                </button>

                {/* User info */}
                {user && (
                    <div className="flex items-center gap-3 px-4 py-3 mt-3 rounded-lg bg-white/5">
                        {user.avatar ? (
                            <img src={user.avatar} alt="" className="w-8 h-8 rounded-full" />
                        ) : (
                            <div className="w-8 h-8 rounded-full bg-neon-cyan/20 flex items-center justify-center text-neon-cyan text-sm font-bold">
                                {(user.name || 'U')[0]}
                            </div>
                        )}
                        <div className="flex-1 min-w-0">
                            <p className="text-sm text-white font-medium truncate">{user.name || 'User'}</p>
                            <p className="text-xs text-gray-500 truncate">{user.email}</p>
                        </div>
                    </div>
                )}
            </div>
        </aside>
    );
}
