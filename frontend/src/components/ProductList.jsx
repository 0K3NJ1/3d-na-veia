import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Trash2, Package } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ModelViewer from './ModelViewer';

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
    const navigate = useNavigate();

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
                <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold text-on-background display-font">Meus Produtos</h1>
                <span className="text-outline-variant text-sm">{products.length} produto(s)</span>
            </div>

            {products.length === 0 ? (
                <div className="surface-high p-6 text-center py-16 border border-dashed border-outline-variant/30">
                    <Package className="w-16 h-16 text-outline-variant/60 mx-auto mb-4" />
                    <h3 className="text-xl text-outline-variant mb-2">Nenhum produto salvo</h3>
                    <p className="text-outline-variant/80 text-sm mb-4">
                        Use a calculadora para criar e salvar seu primeiro produto.
                    </p>
                    <button
                        onClick={() => navigate('/calculator')}
                        className="btn-primary inline-flex cursor-pointer border-none"
                    >
                        Criar Produto
                    </button>
                </div>
            ) : (
                <div className="grid gap-4">
                    {products.map((product) => (
                        <div
                            key={product.id}
                            className="surface-high p-4 flex items-center gap-4 hover:border-primary/40 focus-within:border-primary/40 border border-transparent transition-all duration-200"
                        >
                            {/* Product Image or 3D Model */}
                            <div className="flex-shrink-0">
                                {product.model_3d ? (
                                    <div className="w-24 h-24">
                                        <ModelViewer url={product.model_3d} />
                                    </div>
                                ) : product.image ? (
                                    <img
                                        src={product.image}
                                        alt={product.name}
                                        className="w-16 h-16 object-cover rounded-xl border border-primary/20"
                                    />
                                ) : (
                                    <div className="w-16 h-16 rounded-xl bg-surface-low border border-surface-highest flex items-center justify-center">
                                        <Package className="w-7 h-7 text-outline-variant/60" />
                                    </div>
                                )}
                            </div>
                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                    <h3 className="text-lg font-semibold text-on-background">{product.name}</h3>
                                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                                        {product.marketplace}
                                    </span>
                                    <span className="text-xs px-2 py-0.5 rounded-full bg-secondary/10 text-secondary border border-secondary/20">
                                        {product.category}
                                    </span>
                                </div>

                                <div className="flex items-center gap-6 text-sm">
                                    <div>
                                        <span className="text-outline-variant">Custo: </span>
                                        <span className="text-on-background/80">{formatBRL(product.total_cost)}</span>
                                    </div>
                                    <div>
                                        <span className="text-outline-variant">Preço: </span>
                                        <span className="text-primary font-semibold">{formatBRL(product.suggested_price)}</span>
                                    </div>
                                    <div>
                                        <span className="text-outline-variant">Lucro: </span>
                                        <span className="text-neon-green font-semibold">{formatBRL(product.profit)}</span>
                                    </div>
                                    <div>
                                        <span className="text-outline-variant">Peso: </span>
                                        <span className="text-on-background/80">{product.weight_g}g</span>
                                    </div>
                                    <div>
                                        <span className="text-outline-variant">Tempo: </span>
                                        <span className="text-on-background/80">{product.print_time_hours}h</span>
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={() => handleDelete(product.id)}
                                disabled={deletingId === product.id}
                                className="text-outline-variant hover:text-neon-red transition-colors p-2 rounded-lg hover:bg-neon-red/10 disabled:opacity-50 cursor-pointer"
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
