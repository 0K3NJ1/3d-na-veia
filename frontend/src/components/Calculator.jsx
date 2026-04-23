import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { RotateCcw, Save, Settings, FormInput, ChevronDown, Upload, X, Box } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || '';

const round2 = (v) => Math.round(v * 100) / 100;

function formatBRL(value) {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(value);
}

const MATERIALS = [
    {
        id: 'PLA',
        label: 'PLA',
        color: '#81ecff',
        defaultPrice: 80,
        defaultDescription: 'Material biodegradável, fácil de imprimir. Ideal para peças decorativas e protótipos. Temperatura de extrusão: 190-220°C.'
    },
    {
        id: 'PETG',
        label: 'PETG',
        color: '#00FF88',
        defaultPrice: 100,
        defaultDescription: 'Resistente a impactos e umidade. Boa transparência. Ideal para peças funcionais e recipientes. Temperatura: 220-250°C.'
    },
    {
        id: 'TPU',
        label: 'TPU',
        color: '#e966ff',
        defaultPrice: 120,
        defaultDescription: 'Material flexível e elástico. Resistente a abrasão. Ideal para capas, juntas e sapatos. Temperatura: 210-230°C.'
    },
];

const MARKETPLACES = [
    { id: 'shopee', label: 'Shopee', fee: 14 },
    { id: 'mercadolivre', label: 'Mercado Livre', fee: 16 },
    { id: 'facebook', label: 'Facebook', fee: 0 },
];

const CATEGORIES = [
    { id: 'acessorios', label: 'Acessórios', markup: 250 },
    { id: 'actionfigure', label: 'Action Figure', markup: 250 },
    { id: 'decoracao', label: 'Decoração', markup: 250 },
    { id: 'funcional', label: 'Funcional', markup: 200 },
    { id: 'outros', label: 'Outros', markup: 150 },
    { id: 'personalizado', label: 'Personalizado', markup: 30 },
];

const INITIAL_STATE = {
    name: '',
    image: null,
    model_3d: null,
    material_type: 'PLA',
    material_description: MATERIALS[0].defaultDescription,
    weight_g: 0,
    price_per_kg: 80,
    print_time_hours: 0,
    print_time_min: 0,
    energy_cost_kwh: 0,
    packaging_cost: 0,
    failure_rate: 0,
    extra_costs: 0,
    marketplace: 'shopee',
    marketplace_fee: 14,
    category: 'decoracao',
    markup_percent: 250,
    timeMode: 'hours',
};

export default function Calculator() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const editId = searchParams.get('edit');

    const [form, setForm] = useState(INITIAL_STATE);
    const [results, setResults] = useState({
        custoMaterial: 0,
        custoEnergia: 0,
        custoTotal: 0,
        precoSugerido: 0,
        lucro: 0,
    });
    const [saving, setSaving] = useState(false);
    const [saveMsg, setSaveMsg] = useState('');
    const [loadingEdit, setLoadingEdit] = useState(false);
    const [imagePreview, setImagePreview] = useState(null);
    const [modelFile, setModelFile] = useState(null);
    const [modelPreview, setModelPreview] = useState(null);

    // Compress image to max 400x400 JPEG at 70% quality
    function compressImage(file) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const MAX = 400;
                    let w = img.width, h = img.height;
                    if (w > h) { if (w > MAX) { h = Math.round(h * MAX / w); w = MAX; } }
                    else { if (h > MAX) { w = Math.round(w * MAX / h); h = MAX; } }
                    canvas.width = w;
                    canvas.height = h;
                    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                    resolve(canvas.toDataURL('image/jpeg', 0.7));
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    async function handleImageUpload(e) {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) return;
        const compressed = await compressImage(file);
        setImagePreview(compressed);
        setForm(prev => ({ ...prev, image: compressed }));
    }

    function removeImage() {
        setImagePreview(null);
        setForm(prev => ({ ...prev, image: null }));
    }

    function handleModelUpload(e) {
        const file = e.target.files?.[0];
        if (!file) return;
        const nameLower = file.name.toLowerCase();
        if (nameLower.endsWith('.stl') || nameLower.endsWith('.obj')) {
            setModelFile(file);
            setModelPreview(file.name);
            // we don't save to form.model_3d yet, we do that upon save
        } else {
            alert('Por favor, selecione um arquivo .stl ou .obj');
        }
    }

    function removeModel() {
        setModelFile(null);
        setModelPreview(null);
        setForm(prev => ({ ...prev, model_3d: null }));
    }

    // Load product data when editing
    useEffect(() => {
        if (editId) {
            setLoadingEdit(true);
            axios.get(`${API_URL}/api/products/${editId}`, { withCredentials: true })
                .then(res => {
                    const p = res.data;
                    setImagePreview(p.image || null);
                    setModelPreview(p.model_3d || null);
                    setForm({
                        name: p.name || '',
                        image: p.image || null,
                        model_3d: p.model_3d || null,
                        material_type: p.material_type || 'PLA',
                        material_description: p.material_description || '',
                        weight_g: p.weight_g || 0,
                        price_per_kg: p.price_per_kg || 0,
                        print_time_hours: p.print_time_hours || 0,
                        print_time_min: 0,
                        energy_cost_kwh: p.energy_cost_kwh || 0,
                        packaging_cost: p.packaging_cost || 0,
                        failure_rate: p.failure_rate || 0,
                        extra_costs: p.extra_costs || 0,
                        marketplace: p.marketplace || 'shopee',
                        marketplace_fee: p.marketplace_fee || 14,
                        category: p.category || 'decoracao',
                        markup_percent: p.markup_percent || 250,
                        timeMode: 'hours',
                    });
                })
                .catch(() => setSaveMsg('❌ Erro ao carregar produto para edição'))
                .finally(() => setLoadingEdit(false));
        }
    }, [editId]);

    const calcularPreco = useCallback(() => {
        const PRINTER_WATTAGE = 150;
        const printHours = form.timeMode === 'min'
            ? form.print_time_min / 60
            : form.print_time_hours;

        const custoMaterial = (form.price_per_kg / 1000) * form.weight_g;
        const custoEnergia = (PRINTER_WATTAGE / 1000) * printHours * form.energy_cost_kwh;
        const custoBase = custoMaterial + custoEnergia + form.packaging_cost + form.extra_costs;
        const custoComFalha = custoBase * (1 + form.failure_rate / 100);
        const custoTotal = custoComFalha;
        const precoComMarkup = custoTotal * (1 + form.markup_percent / 100);
        const precoFinal = form.marketplace_fee < 100
            ? precoComMarkup / (1 - form.marketplace_fee / 100)
            : precoComMarkup;
        const lucro = precoFinal - custoTotal;

        setResults({
            custoMaterial: round2(custoMaterial),
            custoEnergia: round2(custoEnergia),
            custoTotal: round2(custoTotal),
            precoSugerido: round2(precoFinal),
            lucro: round2(lucro),
        });
    }, [form]);

    useEffect(() => {
        calcularPreco();
    }, [calcularPreco]);

    function handleChange(field, value) {
        const numValue = typeof value === 'string' && !isNaN(value) && value !== '' ? parseFloat(value) || 0 : value;
        setForm(prev => ({ ...prev, [field]: numValue }));
        setSaveMsg('');
    }

    function selectMaterial(mat) {
        setForm(prev => ({
            ...prev,
            material_type: mat.id,
            material_description: prev.material_description === '' || MATERIALS.some(m => m.defaultDescription === prev.material_description)
                ? mat.defaultDescription
                : prev.material_description,
            price_per_kg: mat.defaultPrice,
        }));
    }

    function selectMarketplace(mp) {
        setForm(prev => ({
            ...prev,
            marketplace: mp.id,
            marketplace_fee: mp.fee,
        }));
    }

    function selectCategory(cat) {
        setForm(prev => ({
            ...prev,
            category: cat.id,
            markup_percent: cat.markup,
        }));
    }

    function resetForm() {
        setForm(INITIAL_STATE);
        setImagePreview(null);
        setModelFile(null);
        setModelPreview(null);
        setSaveMsg('');
        if (editId) navigate('/calculator');
    }

    async function handleSave() {
        if (!form.name.trim()) {
            setSaveMsg('❌ Digite o nome do produto');
            return;
        }

        setSaving(true);
        setSaveMsg('');

        const printHours = form.timeMode === 'min'
            ? form.print_time_min / 60
            : form.print_time_hours;

        let uploadedModelUrl = form.model_3d;

        if (modelFile) {
            const formData = new FormData();
            formData.append('modelFile', modelFile);
            
            try {
                const uploadRes = await axios.post(`${API_URL}/api/products/upload-3d`, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                    withCredentials: true
                });
                uploadedModelUrl = uploadRes.data.url;
            } catch (err) {
                setSaveMsg('❌ Erro no upload do modelo 3D');
                setSaving(false);
                return;
            }
        }

        const payload = {
            name: form.name,
            image: form.image,
            model_3d: uploadedModelUrl,
            material_type: form.material_type,
            material_description: form.material_description,
            weight_g: form.weight_g,
            price_per_kg: form.price_per_kg,
            print_time_hours: printHours,
            energy_cost_kwh: form.energy_cost_kwh,
            packaging_cost: form.packaging_cost,
            failure_rate: form.failure_rate,
            extra_costs: form.extra_costs,
            marketplace: form.marketplace,
            category: form.category,
            markup_percent: form.markup_percent,
            marketplace_fee: form.marketplace_fee,
        };

        try {
            if (editId) {
                await axios.put(`${API_URL}/api/products/${editId}`, payload, { withCredentials: true });
                setSaveMsg('✅ Produto atualizado com sucesso!');
            } else {
                await axios.post(`${API_URL}/api/products`, payload, { withCredentials: true });
                setSaveMsg('✅ Produto salvo com sucesso!');
            }
            setTimeout(() => {
                setSaveMsg('');
                navigate('/dashboard');
            }, 1500);
        } catch (err) {
            const msg = err.response?.data?.error || 'Erro ao salvar produto';
            setSaveMsg(`❌ ${msg}`);
        } finally {
            setSaving(false);
        }
    }

    if (loadingEdit) {
        return (
            <div className="flex items-center justify-center h-96">
                <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
            </div>
        );
    }

    const selectedMat = MATERIALS.find(m => m.id === form.material_type) || MATERIALS[0];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h1 className="text-3xl display-font font-bold text-on-background">
                    {editId ? '✏️ Editar Produto' : 'Calculadora de Preços'}
                </h1>
                {editId && (
                    <button
                        onClick={() => navigate('/calculator')}
                        className="btn-secondary transition-all"
                    >
                        + Novo Produto
                    </button>
                )}
            </div>

            {/* Product name */}
            <div>
                <input
                    type="text"
                    value={form.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    placeholder="Nome do produto (ex: Vaso Decorativo)"
                    className="input-neon text-lg"
                    id="product-name-input"
                />
            </div>

            {/* Media uploads */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Product image upload */}
                <div className="surface-high p-6 space-y-3">
                    <h3 className="text-sm font-bold text-on-background/80 tracking-wider uppercase">
                        <span className="inline-block w-1 h-4 bg-primary rounded mr-2 align-middle" />
                        Foto do Produto
                    </h3>
                    {imagePreview ? (
                        <div className="relative inline-block border-2 border-primary/30 rounded-xl">
                            <img
                                src={imagePreview}
                                alt="Preview"
                                className="w-full max-w-[12rem] h-32 object-cover rounded-xl"
                            />
                            <button
                                onClick={removeImage}
                                className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 text-on-background flex items-center justify-center hover:bg-red-400 transition-colors cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    ) : (
                        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-outline-variant rounded-xl cursor-pointer hover:border-primary/50 hover:bg-surface-low transition-all duration-200">
                            <Upload className="w-8 h-8 text-on-background/80 mb-2" />
                            <span className="text-sm text-on-background/80">Clique para adicionar foto</span>
                            <span className="text-xs text-on-background/80/60 mt-1">JPG, PNG (máx. 400x400)</span>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageUpload}
                                className="hidden"
                                id="product-image-input"
                            />
                        </label>
                    )}
                </div>

                {/* 3D Model upload */}
                <div className="surface-high p-6 space-y-3">
                    <h3 className="text-sm font-bold text-on-background/80 tracking-wider uppercase">
                        <span className="inline-block w-1 h-4 bg-primary rounded mr-2 align-middle" />
                        Modelo 3D
                    </h3>
                    {modelPreview ? (
                        <div className="relative inline-flex items-center justify-center w-full max-w-[15rem] h-32 bg-surface-low rounded-xl border-2 border-primary/30 text-center p-4">
                            <Box className="w-8 h-8 text-primary absolute opacity-20" />
                            <span className="text-primary font-bold break-words text-xs z-10 w-full truncate whitespace-normal line-clamp-3">
                                {modelFile ? modelFile.name : modelPreview}
                            </span>
                            <button
                                onClick={removeModel}
                                className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 text-on-background flex items-center justify-center hover:bg-red-400 transition-colors cursor-pointer z-20"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    ) : (
                        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-outline-variant rounded-xl cursor-pointer hover:border-primary/50 hover:bg-surface-low transition-all duration-200">
                            <Box className="w-8 h-8 text-on-background/80 mb-2" />
                            <span className="text-sm text-on-background/80">Adicionar STL/OBJ</span>
                            <span className="text-xs text-on-background/80/60 mt-1">Máx 50MB</span>
                            <input
                                type="file"
                                accept=".stl,.obj"
                                onChange={handleModelUpload}
                                className="hidden"
                            />
                        </label>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* LEFT COLUMN — Parameters */}
                <div className="space-y-6">
                    <h2 className="text-lg font-semibold text-on-background/80 flex items-center gap-2">
                        <Settings className="w-5 h-5 text-primary" />
                        Parâmetros
                    </h2>

                    {/* Material Selection */}
                    <div className="surface-high p-6 space-y-4">
                        <h3 className="text-sm font-bold text-on-background/80 tracking-wider uppercase">
                            <span className="inline-block w-1 h-4 bg-primary rounded mr-2 align-middle" />
                            Material
                        </h3>

                        {/* Material type tabs */}
                        <div className="flex gap-2">
                            {MATERIALS.map((mat) => (
                                <button
                                    key={mat.id}
                                    onClick={() => selectMaterial(mat)}
                                    className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all duration-200 cursor-pointer ${form.material_type === mat.id
                                        ? 'text-surface shadow-lg'
                                        : 'bg-surface-low border border-outline-variant text-on-background/80 hover:border-outline-variant/80'
                                        }`}
                                    style={form.material_type === mat.id ? {
                                        backgroundColor: mat.color,
                                        boxShadow: `0 0 20px ${mat.color}40`
                                    } : {}}
                                >
                                    {mat.label}
                                </button>
                            ))}
                        </div>

                        {/* Material description */}
                        <div>
                            <label className="text-xs text-on-background/90 font-medium text-sm mb-1.5 block">
                                Descrição do material ({selectedMat.label})
                            </label>
                            <textarea
                                value={form.material_description}
                                onChange={(e) => handleChange('material_description', e.target.value)}
                                className="input-neon resize-none h-20 text-sm"
                                placeholder={`Descreva o material ${selectedMat.label}...`}
                                id="material-description-input"
                            />
                        </div>

                        {/* Weight and price */}
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs text-on-background/90 font-medium text-sm mb-1.5 block">Peso</label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        value={form.weight_g || ''}
                                        onChange={(e) => handleChange('weight_g', e.target.value)}
                                        className="input-neon pr-10"
                                        placeholder="0"
                                        id="weight-input"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-on-background/70 font-bold text-sm">g</span>
                                </div>
                            </div>
                            <div>
                                <label className="text-xs text-on-background/90 font-medium text-sm mb-1.5 block">Preço por kg</label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        value={form.price_per_kg || ''}
                                        onChange={(e) => handleChange('price_per_kg', e.target.value)}
                                        className="input-neon pr-16"
                                        placeholder="0"
                                        id="price-per-kg-input"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-on-background/70 font-bold text-sm">R$/kg</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Time & Energy */}
                    <div className="surface-high p-6 space-y-4">
                        <h3 className="text-sm font-bold text-on-background/80 tracking-wider uppercase">
                            <span className="inline-block w-1 h-4 bg-primary rounded mr-2 align-middle" />
                            Tempo e Energia
                        </h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className="text-xs text-on-background/90 font-medium text-sm">Tempo de impressão</label>
                                    <div className="flex bg-surface-low rounded-md overflow-hidden border border-outline-variant">
                                        <button
                                            onClick={() => handleChange('timeMode', 'hours')}
                                            className={`px-2.5 py-1 text-xs transition-all cursor-pointer ${form.timeMode === 'hours' ? 'bg-primary text-surface font-semibold' : 'text-on-background/80'
                                                }`}
                                        >
                                            Horas
                                        </button>
                                        <button
                                            onClick={() => handleChange('timeMode', 'min')}
                                            className={`px-2.5 py-1 text-xs transition-all cursor-pointer ${form.timeMode === 'min' ? 'bg-primary text-surface font-semibold' : 'text-on-background/80'
                                                }`}
                                        >
                                            Min
                                        </button>
                                    </div>
                                </div>
                                <div className="relative">
                                    <input
                                        type="number"
                                        value={form.timeMode === 'hours' ? (form.print_time_hours || '') : (form.print_time_min || '')}
                                        onChange={(e) => handleChange(
                                            form.timeMode === 'hours' ? 'print_time_hours' : 'print_time_min',
                                            e.target.value
                                        )}
                                        className="input-neon pr-12"
                                        placeholder="0"
                                        id="print-time-input"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-on-background/70 font-bold text-sm">
                                        {form.timeMode === 'hours' ? 'hrs' : 'min'}
                                    </span>
                                </div>
                            </div>
                            <div>
                                <label className="text-xs text-on-background/90 font-medium text-sm mb-1.5 block">Custo energia</label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        value={form.energy_cost_kwh || ''}
                                        onChange={(e) => handleChange('energy_cost_kwh', e.target.value)}
                                        className="input-neon pr-16"
                                        placeholder="0"
                                        id="energy-cost-input"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-on-background/70 font-bold text-sm">R$/kWh</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Additional Costs */}
                    <div className="surface-high p-6 space-y-4">
                        <h3 className="text-sm font-bold text-on-background/80 tracking-wider uppercase">
                            <span className="inline-block w-1 h-4 bg-primary rounded mr-2 align-middle" />
                            Custos Adicionais
                        </h3>
                        <div className="grid grid-cols-3 gap-4">
                            <div>
                                <label className="text-xs text-on-background/90 font-medium text-sm mb-1.5 block">Embalagem</label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        value={form.packaging_cost || ''}
                                        onChange={(e) => handleChange('packaging_cost', e.target.value)}
                                        className="input-neon pr-8"
                                        placeholder="0"
                                        id="packaging-cost-input"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-on-background/70 font-bold text-sm">R$</span>
                                </div>
                            </div>
                            <div>
                                <label className="text-xs text-on-background/90 font-medium text-sm mb-1.5 block">Taxa de falha</label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        value={form.failure_rate || ''}
                                        onChange={(e) => handleChange('failure_rate', e.target.value)}
                                        className="input-neon pr-8"
                                        placeholder="0"
                                        id="failure-rate-input"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-on-background/70 font-bold text-sm">%</span>
                                </div>
                            </div>
                            <div>
                                <label className="text-xs text-on-background/90 font-medium text-sm mb-1.5 block">Custos avulsos</label>
                                <div className="relative">
                                    <input
                                        type="number"
                                        value={form.extra_costs || ''}
                                        onChange={(e) => handleChange('extra_costs', e.target.value)}
                                        className="input-neon pr-8"
                                        placeholder="0"
                                        id="extra-costs-input"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-on-background/70 font-bold text-sm">R$</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Marketplace */}
                    <div className="surface-high p-6 space-y-4">
                        <h3 className="text-sm font-bold text-on-background/80 tracking-wider uppercase">
                            <span className="inline-block w-1 h-4 bg-primary rounded mr-2 align-middle" />
                            Plataforma de Venda
                        </h3>
                        <div className="flex gap-3">
                            {MARKETPLACES.map((mp) => (
                                <button
                                    key={mp.id}
                                    onClick={() => selectMarketplace(mp)}
                                    className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${form.marketplace === mp.id
                                        ? 'bg-primary/15 border-2 border-primary text-primary shadow-[0_0_15px_rgba(129,236,255,0.3)]'
                                        : 'bg-surface-low border border-outline-variant text-on-background/80 hover:border-outline-variant/80'
                                        }`}
                                >
                                    <span>{mp.label}</span>
                                    <span className={`text-xs px-1.5 py-0.5 rounded ${form.marketplace === mp.id ? 'bg-primary/20 text-on-background' : 'bg-surface-highest'
                                        }`}>
                                        {mp.fee}%
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Category */}
                    <div className="surface-high p-6 space-y-4">
                        <h3 className="text-sm font-bold text-on-background/80 tracking-wider uppercase">
                            <span className="inline-block w-1 h-4 bg-primary rounded mr-2 align-middle" />
                            Categoria
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                            {CATEGORIES.map((cat) => (
                                <button
                                    key={cat.id}
                                    onClick={() => selectCategory(cat)}
                                    className={`flex items-center gap-3 py-3 px-4 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer ${form.category === cat.id
                                        ? 'bg-primary/15 border-2 border-primary text-primary shadow-[0_0_15px_rgba(129,236,255,0.3)]'
                                        : 'bg-surface-low border border-outline-variant text-on-background/80 hover:border-outline-variant/80'
                                        }`}
                                >
                                    <div className={`w-2.5 h-2.5 rounded-full ${form.category === cat.id ? 'bg-primary' : 'bg-neon-green'
                                        }`} />
                                    <span className="flex-1 text-left">{cat.label}</span>
                                    <span className="text-xs opacity-60 text-on-background">{cat.markup}%</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* RIGHT COLUMN — Results */}
                <div className="space-y-6">
                    {/* Production costs */}
                    <div className="surface-high p-6">
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="text-lg font-semibold text-on-background">Custos de Produção</h3>
                            <button
                                onClick={resetForm}
                                className="text-on-background/80 hover:text-primary transition-colors p-2 rounded-lg hover:bg-surface-low cursor-pointer"
                                title="Resetar"
                            >
                                <RotateCcw className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div className="flex justify-between items-center py-2">
                                <span className="text-on-background/80">Material ({form.material_type})</span>
                                <span className="text-on-background font-medium">{formatBRL(results.custoMaterial)}</span>
                            </div>
                            <div className="flex justify-between items-center py-2">
                                <span className="text-on-background/80">Energia</span>
                                <span className="text-on-background font-medium">{formatBRL(results.custoEnergia)}</span>
                            </div>
                            <div className="flex justify-between items-center py-2">
                                <span className="text-on-background/80">Amortização</span>
                                <span className="text-on-background font-medium">{formatBRL(0)}</span>
                            </div>
                            <div className="flex justify-between items-center py-2">
                                <span className="text-on-background/80">Embalagem</span>
                                <span className="text-on-background font-medium">{formatBRL(form.packaging_cost)}</span>
                            </div>

                            <div className="border-t border-surface-highest pt-4 mt-2">
                                <div className="flex justify-between items-center bg-primary/5 border border-primary/20 px-4 py-3 rounded-xl">
                                    <span className="text-primary font-bold">Custo Total</span>
                                    <span className="text-primary font-bold text-lg">{formatBRL(results.custoTotal)}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Profit & Price */}
                    <div className="surface-high p-6 space-y-4">
                        <h3 className="text-lg font-semibold text-on-background">Lucro e Preço</h3>

                        <div className="bg-neon-green/5 border border-neon-green/20 rounded-xl p-4">
                            <div className="flex justify-between items-center">
                                <span className="text-neon-green font-medium">Lucro</span>
                                <span className="text-neon-green font-bold text-lg">{formatBRL(results.lucro)}</span>
                            </div>
                        </div>

                        <div className="bg-surface-low rounded-xl p-5 text-center">
                            <p className="text-on-background/70 font-bold text-sm mb-2">Preço Sugerido</p>
                            <p className="text-primary text-4xl font-extrabold gradient-text-cyan glow-cyan display-font">
                                {formatBRL(results.precoSugerido)}
                            </p>
                        </div>

                        <div className="bg-secondary/5 border border-secondary/20 rounded-xl p-4">
                            <div className="flex justify-between items-center">
                                <span className="text-on-background/80">Sugestão de Custo de Anúncio</span>
                                <span className="text-on-background font-medium">{formatBRL(0)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Save button */}
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="btn-primary w-full flex items-center justify-center gap-3 text-lg py-4 disabled:opacity-50 disabled:cursor-not-allowed border-none"
                        id="save-product-btn"
                    >
                        <Save className="w-5 h-5" />
                        {saving ? 'Salvando...' : editId ? '✏️ Atualizar Produto' : '💾 Salvar Produto'}
                    </button>

                    {saveMsg && (
                        <p className={`text-center font-semibold text-sm ${saveMsg.startsWith('✅') ? 'text-neon-green bg-neon-green/10 p-2 rounded' : 'text-neon-red bg-neon-red/10 p-2 rounded'
                            }`}>
                            {saveMsg}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
