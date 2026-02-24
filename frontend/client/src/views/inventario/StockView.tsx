import React, { useState, useEffect, useCallback } from 'react';
import api from '../../api/api'; 
import { 
    Producto, 
    Categoria,
    PaginatedResponse 
} from '../../api/api'; 
import StockForm from './StockForm'; 
import { 
    Search, RotateCw, AlertTriangle, 
    CheckCircle2, XCircle, AlertCircle, FileSpreadsheet 
} from 'lucide-react';

const formatCLP = (value: number | string): string => {
    let numericValue = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(numericValue)) numericValue = 0;
    return new Intl.NumberFormat('es-CL', {
        style: 'currency',
        currency: 'CLP',
        minimumFractionDigits: 0
    }).format(numericValue);
};

const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return 'Sin fecha';
    return dateString.split('T')[0];
};

const StockView: React.FC = () => { 
    const [productos, setProductos] = useState<Producto[]>([]); 
    const [categorias, setCategorias] = useState<Categoria[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [showForm, setShowForm] = useState<boolean>(false); 
    const [selectedProduct, setSelectedProduct] = useState<Producto | null>(null);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [showReasonModal, setShowReasonModal] = useState<boolean>(false);
    const [reasonText, setReasonText] = useState<string>('');
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [filterCategory, setFilterCategory] = useState<number | 'all'>('all');

    // --- FUNCIONES DE CONTROL ---

    const handleCloseForm = () => {
        setSelectedProduct(null);
        setShowForm(false);
    };

    const handleSuccessfulSubmit = () => {
        handleCloseForm();
        fetchData();
        setStatusMessage('✅ Inventario actualizado correctamente.');
        setTimeout(() => setStatusMessage(null), 3000);
    };

    const handleViewReason = (reason: string) => {
        setReasonText(reason);
        setShowReasonModal(true);
    };

    const handleAdjustStock = (product: Producto) => { 
        setSelectedProduct({ 
            ...product, 
            isAdjustingStock: true, 
            isAdjustingMinStock: true, 
            isAdjustingStatus: true, 
        } as any); 
        setShowForm(true);
    };

    // --- LÓGICA DE DATOS ---

    const extraerLista = (res: any) => {
        const base = res?.data || res;
        if (Array.isArray(base)) return base;
        if (base?.results && Array.isArray(base.results)) return base.results;
        return [];
    };

    const fetchCategorias = useCallback(async () => {
        try {
            const res: any = await api.get('/categorias/'); 
            setCategorias(extraerLista(res)); 
        } catch (err) { console.error(err); }
    }, []);

    const fetchProductos = useCallback(async () => {
        try {
            let url = '/productos/';
            const params = new URLSearchParams();
            if (filterCategory !== 'all') params.append('categoria', String(filterCategory));
            if (params.toString()) url += `?${params.toString()}`;

            const res: any = await api.get(url);
            setProductos(extraerLista(res).sort((a: any, b: any) => a.id - b.id));
        } catch (error) { console.error(error); }
    }, [filterCategory]);

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        await Promise.all([fetchCategorias(), fetchProductos()]);
        setIsLoading(false);
    }, [fetchProductos, fetchCategorias]);

    useEffect(() => { fetchData(); }, [fetchData]);

    // 🛑 FILTRO POR PRIMERA LETRA (EXACTO) 🛑
    const productosFiltrados = productos.filter(p => 
        p.nombre?.toLowerCase().startsWith(searchTerm.toLowerCase())
    );

    const getItemStatus = (item: Producto) => {
        const isBajoStock = item.stock_actual < item.stock_minimo;
        if (!item.estado_activo) return { text: 'Inactivo', style: 'bg-red-50 dark:bg-red-900/20 text-red-500 border-red-100 dark:border-red-900/50', icon: <XCircle size={12}/> };
        if (isBajoStock) return { text: 'Bajo Stock', style: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 border-orange-100 dark:border-orange-900/50', icon: <AlertTriangle size={12}/> };
        return { text: 'Óptimo', style: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 border-emerald-100 dark:border-emerald-900/50', icon: <CheckCircle2 size={12}/> };
    };

    return (
        <div className="w-full min-h-screen p-4 md:p-10 bg-slate-50 dark:bg-slate-950 transition-all duration-300">
            <header className="mb-10 text-left">
                <h1 className="text-3xl font-black text-slate-800 dark:text-white tracking-tighter uppercase italic">Control de Stock</h1>
                <p className="text-blue-600 dark:text-blue-400 font-bold uppercase text-[10px] tracking-[0.2em] mt-1 italic">Inventario en tiempo real</p>
            </header>

            {statusMessage && (
                <div className="mb-6 p-4 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-2xl font-bold text-sm italic">
                    {statusMessage}
                </div>
            )}

            {/* BARRA DE BÚSQUEDA Y FILTROS */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-[28px] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row gap-4 items-center mb-8">
                <div className="relative flex-1 w-full text-slate-700 dark:text-white">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                    <input 
                        type="text"
                        placeholder="Buscar por primera letra..."
                        className="w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 font-bold transition-all text-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="flex items-center gap-3 w-full md:w-auto">
                    <select 
                        className="flex-1 md:flex-none bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest text-slate-600 dark:text-slate-200 outline-none"
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
                    >
                        <option value="all">Categorías</option>
                        {categorias.map(cat => <option key={cat.id} value={cat.id}>{cat.nombre}</option>)}
                    </select>
                    <button onClick={fetchData} className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-2xl hover:bg-blue-100 border border-blue-100 dark:border-blue-900/50">
                        <RotateCw size={20} className={isLoading ? 'animate-spin' : ''} />
                    </button>
                </div>
            </div>

            {/* TABLA RESPONSIVA */}
            <div className="bg-white dark:bg-slate-900 rounded-[40px] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden text-left">
                <div className="overflow-x-auto scrollbar-hide">
                    <table className="w-full text-left border-collapse min-w-[900px]">
                        <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-[10px] font-black uppercase tracking-[0.15em] border-b border-slate-100 dark:border-slate-800">
                                <th className="px-8 py-5">Estado</th>
                                <th className="px-8 py-5">Última Act.</th>
                                <th className="px-8 py-5">Producto / Categoría</th>
                                <th className="px-8 py-5">Existencias</th>
                                <th className="px-8 py-5">Mínimo</th>
                                <th className="px-8 py-5 text-center">Acción</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                            {productosFiltrados.map((item) => {
                                const status = getItemStatus(item);
                                return (
                                    <tr key={item.id} className="hover:bg-blue-50/20 dark:hover:bg-slate-800/40 transition-colors italic group">
                                        <td className="px-8 py-4">
                                            {item.estado_activo ? (
                                                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase border ${status.style}`}>
                                                    {status.icon} {status.text}
                                                </span>
                                            ) : (
                                                <button 
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleViewReason(item.motivo_desactivacion || 'No hay motivo registrado.');
                                                    }}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase border bg-red-50 dark:bg-red-900/20 text-red-500 border-red-100 dark:border-red-900/50 underline decoration-dotted hover:scale-105 transition-all"
                                                >
                                                    <XCircle size={12} /> Inactivo
                                                </button>
                                            )}
                                        </td>
                                        <td className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                                            {formatDate((item as any).ultima_actualizacion)}
                                        </td>
                                        <td className="px-8 py-4">
                                            <div className="font-black text-slate-700 dark:text-slate-200 uppercase text-xs group-hover:text-blue-600">{item.nombre}</div>
                                            <div className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{item.categoria_nombre}</div>
                                        </td>
                                        <td className="px-8 py-4 font-black text-blue-600 dark:text-blue-400 text-sm">
                                            {item.stock_actual} <span className="text-[9px] opacity-60 uppercase font-bold text-slate-400">{item.unidad_medida}</span>
                                        </td>
                                        <td className="px-8 py-4 font-bold text-slate-400 text-xs">
                                            {item.stock_minimo} {item.unidad_medida}
                                        </td>
                                        <td className="px-8 py-4 text-center">
                                            {/* BOTÓN AJUSTAR - MÁXIMA VISIBILIDAD */}
                                            <button 
                                                onClick={() => handleAdjustStock(item)}
                                                className="px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-md active:scale-95
                                                        /* MODO CLARO */
                                                        bg-blue-600 text-white hover:bg-blue-700 shadow-blue-500/20
                                                        /* MODO OSCURO (CORREGIDO PARA VISIBILIDAD MÁXIMA) */
                                                        dark:bg-slate-800 dark:text-blue-400 dark:border dark:border-blue-500/50 
                                                        dark:hover:bg-blue-500 dark:hover:text-white dark:shadow-blue-500/10"
                                            >
                                                Ajustar
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* MODAL FORMULARIO */}
            {showForm && (
                <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-2 md:p-4">
                    <div className="bg-white dark:bg-slate-900 w-full max-w-2xl max-h-[95vh] overflow-y-auto rounded-[40px] shadow-2xl relative border border-slate-200 dark:border-slate-700">
                        <StockForm 
                            onSuccessfulSubmit={handleSuccessfulSubmit} 
                            onClose={handleCloseForm} 
                            initialData={selectedProduct} 
                        />
                    </div>
                </div>
            )}

            {/* MODAL DE MOTIVO DE BAJA */}
            {showReasonModal && (
                <div 
                    className="fixed inset-0 flex items-center justify-center z-[10000] p-4 bg-slate-950/80 backdrop-blur-md"
                    onClick={() => setShowReasonModal(false)}
                >
                    <div 
                        className="bg-white dark:bg-slate-900 p-8 md:p-12 rounded-[45px] max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 text-left relative animate-in zoom-in-95 duration-200"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="flex items-center gap-4 text-red-500 mb-8 font-black uppercase tracking-tighter italic text-xl">
                            <AlertCircle size={32} /> Motivo de Baja
                        </div>
                        <div className="text-slate-600 dark:text-slate-300 font-bold italic bg-slate-50 dark:bg-slate-800 p-8 rounded-[30px] border border-slate-100 dark:border-slate-800 min-h-[140px] shadow-inner flex items-center">
                            {reasonText}
                        </div>
                        <button 
                            onClick={() => setShowReasonModal(false)}
                            className="w-full mt-8 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black py-4 rounded-3xl uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all shadow-xl"
                        >
                            Cerrar
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default StockView;