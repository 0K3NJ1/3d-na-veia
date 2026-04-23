import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import {
    TrendingUp, Percent, Box, Upload, Plus, Pencil, Trash2, Package,
    ShoppingCart, ChevronDown, DollarSign
} from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || '';

function formatBRL(value) {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(value);
}

function formatDate(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function CustomTooltip({ active, payload, label }) {
    if (!active || !payload || !payload.length) return null;
    return (
        <div className="surface-high !p-4 !rounded-lg border border-primary/30">
            <p className="text-outline-variant text-xs mb-2">{label}</p>
            {payload.map((entry, i) => (
                <div key={i} className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
                    <span className="text-on-background/80">{entry.name}:</span>
                    <span className="font-semibold text-on-background">{formatBRL(entry.value)}</span>
                </div>
            ))}
        </div>
    );
}

const MATERIAL_COLORS = {
    PLA: '#81ecff',
    PETG: '#00FF88',
    TPU: '#e966ff',
};

const TAB_THEMES = {
    receita: { text: 'text-primary', border: 'border-primary', bg: 'bg-primary/10' },
    margem: { text: 'text-neon-green', border: 'border-neon-green', bg: 'bg-neon-green/10' },
    produtos: { text: 'text-secondary', border: 'border-secondary', bg: 'bg-secondary/10' },
};

export default function Dashboard() {
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [products, setProducts] = useState([]);
    const [sales, setSales] = useState([]);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('all');
    const [deletingId, setDeletingId] = useState(null);
    const [activeTab, setActiveTab] = useState('receita');

    // Sales form state
    const [saleForm, setSaleForm] = useState({
        product_id: '',
        sold_price: '',
        quantity: 1,
    });
    const [savingSale, setSavingSale] = useState(false);
    const [deletingSaleId, setDeletingSaleId] = useState(null);

    useEffect(() => {
        fetchAll();
    }, []);

    async function fetchAll() {
        setLoading(true);
        try {
            const [dashRes, prodRes, salesRes] = await Promise.all([
                axios.get(`${API_URL}/api/dashboard`, { withCredentials: true }).catch(() => null),
                axios.get(`${API_URL}/api/products`, { withCredentials: true }).catch(() => null),
                axios.get(`${API_URL}/api/sales`, { withCredentials: true }).catch(() => null),
            ]);

            if (dashRes) setData(dashRes.data);
            else setData({
                receitaTotal: 0, margemMedia: 0, totalProdutos: 0,
                chartData: [
                    { date: 'Jan', faturamento: 0, lucro: 0, custo: 0 },
                    { date: 'Fev', faturamento: 0, lucro: 0, custo: 0 },
                    { date: 'Mar', faturamento: 0, lucro: 0, custo: 0 },
                ]
            });

            if (prodRes) setProducts(prodRes.data);
            if (salesRes) setSales(salesRes.data);
        } finally {
            setLoading(false);
        }
    }

    // When product is selected in sales form, auto-fill the suggested price
    function handleProductSelect(productId) {
        const product = products.find(p => p.id === Number(productId));
        setSaleForm({
            product_id: productId,
            sold_price: product ? product.suggested_price : '',
            quantity: 1,
        });
    }

    async function handleSaleSubmit(e) {
        e.preventDefault();
        if (!saleForm.product_id || !saleForm.sold_price) return;
        setSavingSale(true);
        try {
            const res = await axios.post(`${API_URL}/api/sales`, {
                product_id: Number(saleForm.product_id),
                sold_price: Number(saleForm.sold_price),
                quantity: Number(saleForm.quantity) || 1,
            }, { withCredentials: true });

            setSales(prev => [res.data, ...prev]);
            setSaleForm({ product_id: '', sold_price: '', quantity: 1 });

            // Refresh dashboard stats
            const dashRes = await axios.get(`${API_URL}/api/dashboard`, { withCredentials: true });
            if (dashRes) setData(dashRes.data);
        } catch (err) {
            alert(err.response?.data?.error || 'Erro ao registrar venda');
        } finally {
            setSavingSale(false);
        }
    }

    async function handleDeleteSale(id) {
        if (!confirm('Excluir esta venda?')) return;
        setDeletingSaleId(id);
        try {
            await axios.delete(`${API_URL}/api/sales/${id}`, { withCredentials: true });
            setSales(prev => prev.filter(s => s.id !== id));
            const dashRes = await axios.get(`${API_URL}/api/dashboard`, { withCredentials: true });
            if (dashRes) setData(dashRes.data);
        } catch (err) {
            alert('Erro ao excluir venda');
        } finally {
            setDeletingSaleId(null);
        }
    }

    async function handleDeleteProduct(id) {
        if (!confirm('Tem certeza que deseja excluir este produto?')) return;
        setDeletingId(id);
        try {
            await axios.delete(`${API_URL}/api/products/${id}`, { withCredentials: true });
            setProducts(prev => prev.filter(p => p.id !== id));
            const dashRes = await axios.get(`${API_URL}/api/dashboard`, { withCredentials: true });
            if (dashRes) setData(dashRes.data);
        } catch (err) {
            alert('Erro ao excluir produto');
        } finally {
            setDeletingId(null);
        }
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
            </div>
        );
    }

    const tabs = [
        { id: 'receita', label: 'RECEITA TOTAL', value: formatBRL(data?.receitaTotal || 0), icon: TrendingUp },
        { id: 'margem', label: 'MARGEM MÉDIA', value: `${(data?.margemMedia || 0).toFixed(1)}%`, icon: Percent },
        { id: 'produtos', label: 'PRODUTOS', value: data?.totalProdutos || 0, icon: Box },
    ];

    const selectedProduct = products.find(p => p.id === Number(saleForm.product_id));

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h1 className="text-3xl display-font font-bold text-on-background">Painel</h1>
                <div className="flex items-center gap-3">
                    <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-outline-variant text-outline-variant hover:border-primary/50 hover:text-on-background transition-all duration-200">
                        <Upload className="w-4 h-4" />
                        Exportar
                    </button>
                    <button
                        onClick={() => navigate('/calculator')}
                        className="btn-primary flex items-center gap-2"
                    >
                        <Plus className="w-4 h-4" />
                        Novo Produto
                    </button>
                </div>
            </div>

            {/* Tabs Row */}
            <div className="flex flex-wrap gap-2 border-b border-surface-highest pb-px">
                {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    const theme = TAB_THEMES[tab.id];

                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`flex flex-col items-start gap-1 px-6 py-4 border-b-2 font-medium transition-all duration-300 rounded-t-xl group cursor-pointer ${isActive
                                ? `${theme.border} ${theme.bg}`
                                : 'border-transparent hover:bg-surface-low/50'
                                }`}
                        >
                            <div className={`flex items-center gap-2 text-sm font-semibold tracking-wider transition-colors ${isActive ? theme.text : 'text-outline-variant group-hover:text-on-background/80'}`}>
                                <Icon className="w-4 h-4" />
                                {tab.label}
                            </div>
                            <div className={`text-3xl font-bold transition-colors ${isActive ? 'text-on-background' : 'text-outline-variant group-hover:text-on-background'}`}>
                                {tab.value}
                            </div>
                        </button>
                    );
                })}
            </div>

            {/* Tab Contents */}
            <div className="pt-2">
                {/* ======= RECEITA TAB ======= */}
                {activeTab === 'receita' && (
                    <div className="space-y-6">
                        {/* Register Sale Form */}
                        <div className="surface-high p-6">
                            <h2 className="text-lg font-semibold text-on-background flex items-center gap-2 mb-5">
                                <ShoppingCart className="w-5 h-5 text-primary" />
                                Registrar Venda
                            </h2>

                            {products.length === 0 ? (
                                <div className="text-center py-6 text-outline-variant text-sm">
                                    <p>Cadastre um produto na calculadora antes de registrar vendas.</p>
                                    <button onClick={() => navigate('/calculator')} className="text-primary hover:underline mt-2 cursor-pointer">
                                        Ir para Calculadora
                                    </button>
                                </div>
                            ) : (
                                <form onSubmit={handleSaleSubmit} className="space-y-4">
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                                        {/* Product Selector */}
                                        <div className="md:col-span-1">
                                            <label className="text-xs text-outline-variant mb-1 block">Produto</label>
                                            <div className="relative">
                                                <select
                                                    value={saleForm.product_id}
                                                    onChange={(e) => handleProductSelect(e.target.value)}
                                                    className="w-full bg-surface border border-outline-variant rounded-xl px-4 py-3 text-on-background appearance-none focus:border-primary focus:outline-none transition-colors pr-10 cursor-pointer"
                                                    required
                                                >
                                                    <option value="">Selecionar produto</option>
                                                    {products.map(p => (
                                                        <option key={p.id} value={p.id}>{p.name} ({p.material_type})</option>
                                                    ))}
                                                </select>
                                                <ChevronDown className="w-4 h-4 text-outline-variant absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                            </div>
                                        </div>

                                        {/* Suggested Price (read-only) */}
                                        <div>
                                            <label className="text-xs text-outline-variant mb-1 block">Preço Sugerido</label>
                                            <div className="bg-surface-low border border-surface-highest rounded-xl px-4 py-3 text-outline-variant">
                                                {selectedProduct ? formatBRL(selectedProduct.suggested_price) : 'R$ 0,00'}
                                            </div>
                                        </div>

                                        {/* Sold Price */}
                                        <div>
                                            <label className="text-xs text-outline-variant mb-1 block">Preço Vendido (R$)</label>
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={saleForm.sold_price}
                                                onChange={(e) => setSaleForm(f => ({ ...f, sold_price: e.target.value }))}
                                                placeholder="0.00"
                                                className="w-full bg-surface border border-outline-variant rounded-xl px-4 py-3 text-on-background placeholder-outline-variant/50 focus:border-primary focus:outline-none transition-colors"
                                                required
                                            />
                                        </div>

                                        {/* Quantity */}
                                        <div className="flex items-end gap-3">
                                            <div className="flex-1">
                                                <label className="text-xs text-outline-variant mb-1 block">Qtd</label>
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={saleForm.quantity}
                                                    onChange={(e) => setSaleForm(f => ({ ...f, quantity: e.target.value }))}
                                                    className="w-full bg-surface border border-outline-variant rounded-xl px-4 py-3 text-on-background focus:border-primary focus:outline-none transition-colors"
                                                    required
                                                />
                                            </div>
                                            <button
                                                type="submit"
                                                disabled={savingSale || !saleForm.product_id}
                                                className="btn-primary px-6 py-3 disabled:opacity-50 flex items-center gap-2 shrink-0 border-none"
                                            >
                                                <DollarSign className="w-4 h-4" />
                                                {savingSale ? 'Salvando...' : 'Registrar'}
                                            </button>
                                        </div>
                                    </div>
                                </form>
                            )}
                        </div>

                        {/* Chart */}
                        <div className="surface-high p-6">
                            <div className="flex items-center justify-between mb-6">
                                <h2 className="text-xl font-semibold text-on-background">Faturamento vs Lucro vs Custo</h2>
                                <select
                                    value={period}
                                    onChange={(e) => setPeriod(e.target.value)}
                                    className="bg-surface border border-outline-variant rounded-lg px-3 py-2 text-sm text-outline-variant focus:border-primary focus:outline-none cursor-pointer"
                                >
                                    <option value="7d">7 dias</option>
                                    <option value="30d">30 dias</option>
                                    <option value="90d">90 dias</option>
                                    <option value="1y">1 ano</option>
                                    <option value="all">Analytics</option>
                                </select>
                            </div>

                            <ResponsiveContainer width="100%" height={260}>
                                <LineChart data={data?.chartData || []}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                    <XAxis dataKey="date" stroke="#444756" tick={{ fill: '#e2e4f6', fontSize: 12 }} />
                                    <YAxis stroke="#444756" tick={{ fill: '#e2e4f6', fontSize: 12 }} tickFormatter={(v) => formatBRL(v)} />
                                    <Tooltip content={<CustomTooltip />} />
                                    <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                                    <Line type="monotone" dataKey="faturamento" name="Faturamento" stroke="#81ecff" strokeWidth={2.5} dot={false} activeDot={{ r: 6, fill: '#81ecff', stroke: '#0e1320', strokeWidth: 2 }} />
                                    <Line type="monotone" dataKey="lucro" name="Lucro" stroke="#00FF88" strokeWidth={2.5} dot={false} activeDot={{ r: 6, fill: '#00FF88', stroke: '#0e1320', strokeWidth: 2 }} />
                                    <Line type="monotone" dataKey="custo" name="Custo" stroke="#FF4444" strokeWidth={2.5} dot={false} activeDot={{ r: 6, fill: '#FF4444', stroke: '#0e1320', strokeWidth: 2 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Sales History */}
                        <div className="surface-high p-6">
                            <div className="flex items-center justify-between mb-5">
                                <h2 className="text-lg font-semibold text-on-background flex items-center gap-2">
                                    <TrendingUp className="w-5 h-5 text-primary" />
                                    Histórico de Vendas
                                </h2>
                                <span className="text-sm text-outline-variant">{sales.length} venda(s)</span>
                            </div>

                            {sales.length === 0 ? (
                                <div className="text-center py-8 text-outline-variant text-sm">
                                    Nenhuma venda registrada.
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b border-surface-highest text-outline-variant text-xs uppercase tracking-wider">
                                                <th className="text-left pb-3 pr-4">Data</th>
                                                <th className="text-left pb-3 pr-4">Produto</th>
                                                <th className="text-right pb-3 pr-4">Preço Sugerido</th>
                                                <th className="text-right pb-3 pr-4">Preço Vendido</th>
                                                <th className="text-center pb-3 pr-4">Qtd</th>
                                                <th className="text-right pb-3 pr-4">Total</th>
                                                <th className="text-right pb-3"></th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {sales.map((sale) => {
                                                const total = (sale.sold_price || 0) * (sale.quantity || 1);
                                                const diff = sale.sold_price - sale.suggested_price;
                                                const matColor = MATERIAL_COLORS[sale.material_type] || '#81ecff';

                                                return (
                                                    <tr key={sale.id} className="border-b border-surface-highest/50 hover:bg-surface-highest/30 transition-colors group">
                                                        <td className="py-3 pr-4 text-outline-variant">{formatDate(sale.sold_at)}</td>
                                                        <td className="py-3 pr-4">
                                                            <div className="flex items-center gap-2">
                                                                <div
                                                                    className="w-6 h-6 rounded text-[10px] font-bold flex items-center justify-center text-surface-highest shrink-0"
                                                                    style={{ backgroundColor: matColor }}
                                                                >
                                                                    {sale.material_type || '?'}
                                                                </div>
                                                                <span className="text-on-background">{sale.product_name}</span>
                                                            </div>
                                                        </td>
                                                        <td className="py-3 pr-4 text-right text-outline-variant">{formatBRL(sale.suggested_price)}</td>
                                                        <td className="py-3 pr-4 text-right">
                                                            <span className="text-on-background font-medium">{formatBRL(sale.sold_price)}</span>
                                                            {diff !== 0 && (
                                                                <span className={`ml-2 text-xs ${diff > 0 ? 'text-neon-green' : 'text-red-400'}`}>
                                                                    {diff > 0 ? '+' : ''}{formatBRL(diff)}
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="py-3 pr-4 text-center text-on-background/80">{sale.quantity}</td>
                                                        <td className="py-3 pr-4 text-right text-primary font-semibold">{formatBRL(total)}</td>
                                                        <td className="py-3 text-right">
                                                            <button
                                                                onClick={() => handleDeleteSale(sale.id)}
                                                                disabled={deletingSaleId === sale.id}
                                                                className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-outline-variant hover:text-red-400 hover:bg-red-500/10 transition-all disabled:opacity-50 cursor-pointer"
                                                                title="Excluir venda"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* ======= MARGEM TAB ======= */}
                {activeTab === 'margem' && (
                    <div className="surface-high flex flex-col items-center justify-center p-16 border-t-[3px] border-neon-green/80">
                        <Percent className="w-20 h-20 text-neon-green mb-6 opacity-80" />
                        <h2 className="text-2xl font-bold text-on-background mb-3 display-font">Análise de Margem</h2>
                        <p className="text-outline-variant text-center max-w-lg mb-8">
                            Sua margem média de lucro atual está em <strong className="text-neon-green">{`${(data?.margemMedia || 0).toFixed(1)}%`}</strong>.
                            Mantenha a precificação das suas impressões 3D saudáveis para garantir o crescimento do seu negócio.
                        </p>
                        <button onClick={() => navigate('/calculator')} className="px-6 py-2.5 rounded-xl bg-neon-green/10 text-neon-green font-semibold border border-neon-green/30 hover:bg-neon-green/20 transition-all cursor-pointer">
                            Otimizar Preços
                        </button>
                    </div>
                )}

                {/* ======= PRODUTOS TAB ======= */}
                {activeTab === 'produtos' && (
                    <div className="surface-high p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-semibold text-on-background flex items-center gap-2">
                                <Package className="w-5 h-5 text-secondary" />
                                Catálogo de Produtos
                            </h2>
                            <span className="text-sm px-3 py-1 rounded-full bg-secondary/10 text-secondary font-medium border border-secondary/20">
                                {products.length} {products.length === 1 ? 'produto' : 'produtos'}
                            </span>
                        </div>

                        {products.length === 0 ? (
                            <div className="text-center py-12 border border-dashed border-surface-highest rounded-xl bg-surface-low/30">
                                <Package className="w-16 h-16 text-outline-variant mx-auto mb-4" />
                                <p className="text-outline-variant mb-2">Seu catálogo está vazio</p>
                                <button
                                    onClick={() => navigate('/calculator')}
                                    className="text-secondary font-medium hover:text-on-background transition-colors underline decoration-secondary/30 underline-offset-4 cursor-pointer"
                                >
                                    Adicionar primeiro produto
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {products.map((product) => {
                                    const matColor = MATERIAL_COLORS[product.material_type] || '#81ecff';
                                    return (
                                        <div
                                            key={product.id}
                                            className="flex items-center gap-4 bg-surface-low/80 border border-surface-highest rounded-xl p-4 hover:border-secondary/30 transition-all duration-200 group"
                                        >
                                            {product.image ? (
                                                <img
                                                    src={product.image}
                                                    alt={product.name}
                                                    className="w-10 h-10 rounded-lg object-cover border border-secondary/20 shrink-0"
                                                />
                                            ) : (
                                                <div
                                                    className="w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold text-surface-highest shrink-0"
                                                    style={{ backgroundColor: matColor }}
                                                >
                                                    {product.material_type || 'PLA'}
                                                </div>
                                            )}

                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <h3 className="text-on-background font-semibold truncate">{product.name}</h3>
                                                    <span className="text-xs px-2 py-0.5 rounded-full bg-surface-highest/50 text-outline-variant border border-surface-highest shrink-0">
                                                        {product.marketplace}
                                                    </span>
                                                    <span className="text-xs px-2 py-0.5 rounded-full bg-surface-highest/50 text-outline-variant border border-surface-highest shrink-0">
                                                        {product.category}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-4 text-xs text-outline-variant">
                                                    <span>{product.weight_g}g</span>
                                                    <span>{product.print_time_hours}h</span>
                                                    {product.material_description && (
                                                        <span className="truncate max-w-[200px]" title={product.material_description}>
                                                            {product.material_description}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="text-right shrink-0 mr-4">
                                                <p className="text-on-background font-bold">{formatBRL(product.suggested_price)}</p>
                                                <p className="text-neon-green text-xs">Lucro: {formatBRL(product.profit)}</p>
                                            </div>

                                            <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={() => navigate(`/calculator?edit=${product.id}`)}
                                                    className="p-2 rounded-lg text-outline-variant hover:text-primary hover:bg-primary/10 transition-all cursor-pointer"
                                                    title="Editar"
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteProduct(product.id)}
                                                    disabled={deletingId === product.id}
                                                    className="p-2 rounded-lg text-outline-variant hover:text-neon-red hover:bg-red-500/10 transition-all disabled:opacity-50 cursor-pointer"
                                                    title="Excluir"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
