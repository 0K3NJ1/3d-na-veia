import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Trash2, Package, AlertTriangle, ImageIcon } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || '';

function formatBRL(value) {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(value);
}

export default function ProductList() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deletingId, setDeletingId] = useState(null);

    useEffect(() => {
        fetchProducts();
    }, []);

    async function fetchProducts() {
        try {
            const res = await axios.get(`${API_URL}/api/products`, { withCredentials: true });
            setProducts(res.data);
        } catch (err) {
            console.error('Error fetching products:', err);
        } finally {
            setLoading(false);
        }
    }

    async function handleDelete(id) {
        if (!confirm('Tem certeza que deseja excluir este produto?')) return;

        setDeletingId(id);
        try {
            await axios.delete(`${API_URL}/api/products/${id}`, { withCredentials: true });
            setProducts(prev => prev.filter(p => p.id !== id));
        } catch (err) {
            console.error('Error deleting product:', err);
            alert('Erro ao excluir produto');
        } finally {
            setDeletingId(null);
        }
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="w-12 h-12 border-4 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold text-white">Meus Produtos</h1>
                <span className="text-gray-400 text-sm">{products.length} produto(s)</span>
            </div>

            {products.length === 0 ? (
                <div className="glass-card text-center py-16">
                    <Package className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                    <h3 className="text-xl text-gray-400 mb-2">Nenhum produto salvo</h3>
                    <p className="text-gray-500 text-sm">
                        Use a calculadora para criar e salvar seu primeiro produto.
                    </p>
                </div>
            ) : (
                <div className="grid gap-4">
                    {products.map((product) => (
                        <div
                            key={product.id}
                            className="glass-card flex items-center gap-4 hover:border-neon-cyan/40 transition-all duration-200"
                        >
                            {/* Product Image */}
                            <div className="flex-shrink-0">
                                {product.image ? (
                                    <img
                                        src={product.image}
                                        alt={product.name}
                                        className="w-16 h-16 object-cover rounded-xl border border-neon-cyan/20"
                                    />
                                ) : (
                                    <div className="w-16 h-16 rounded-xl bg-bg-secondary border border-gray-700 flex items-center justify-center">
                                        <Package className="w-7 h-7 text-gray-600" />
                                    </div>
                                )}
                            </div>
                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                    <h3 className="text-lg font-semibold text-white">{product.name}</h3>
                                    <span className="text-xs px-2 py-0.5 rounded-full bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20">
                                        {product.marketplace}
                                    </span>
                                    <span className="text-xs px-2 py-0.5 rounded-full bg-neon-purple/10 text-neon-purple border border-neon-purple/20">
                                        {product.category}
                                    </span>
                                </div>

                                <div className="flex items-center gap-6 text-sm">
                                    <div>
                                        <span className="text-gray-500">Custo: </span>
                                        <span className="text-gray-300">{formatBRL(product.total_cost)}</span>
                                    </div>
                                    <div>
                                        <span className="text-gray-500">Preço: </span>
                                        <span className="text-neon-cyan font-semibold">{formatBRL(product.suggested_price)}</span>
                                    </div>
                                    <div>
                                        <span className="text-gray-500">Lucro: </span>
                                        <span className="text-neon-green font-semibold">{formatBRL(product.profit)}</span>
                                    </div>
                                    <div>
                                        <span className="text-gray-500">Peso: </span>
                                        <span className="text-gray-300">{product.weight_g}g</span>
                                    </div>
                                    <div>
                                        <span className="text-gray-500">Tempo: </span>
                                        <span className="text-gray-300">{product.print_time_hours}h</span>
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={() => handleDelete(product.id)}
                                disabled={deletingId === product.id}
                                className="text-gray-500 hover:text-neon-red transition-colors p-2 rounded-lg hover:bg-red-500/10 disabled:opacity-50"
                            >
                                <Trash2 className="w-5 h-5" />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
