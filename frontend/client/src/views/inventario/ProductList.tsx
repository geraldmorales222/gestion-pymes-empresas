import React, { useState, useEffect, useCallback } from 'react';
import api from '../../api/api'; 
import { 
    Producto, 
    PaginatedResponse 
} from '../../api/api'; 
import ProductForm from './ProductForm'; 
import { 
    Plus, Search, RotateCw, Edit3, Trash2, 
    AlertCircle, CheckCircle2, XCircle, FileSpreadsheet, ChevronDown, Calendar 
} from 'lucide-react';

interface InversionResponse {
    inversion_total_mp: string | number;
}

const formatCLP = (value: number | string): string => {
    let numericValue = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(numericValue)) numericValue = 0;
    return new Intl.NumberFormat('es-CL', {
        style: 'currency',
        currency: 'CLP',
        minimumFractionDigits: 0
    }).format(numericValue);
};

const ProductList: React.FC = () => {
    const [productos, setProductos] = useState<Producto[]>([]); 
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [showForm, setShowForm] = useState<boolean>(false);
    const [selectedProduct, setSelectedProduct] = useState<Producto | null>(null); 
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [totalInversion, setTotalInversion] = useState<number>(0); 
    const [showReasonModal, setShowReasonModal] = useState<boolean>(false);
    const [reasonText, setReasonText] = useState<string>('');
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [filterType, setFilterType] = useState<'all' | 'insumo' | 'producto' | 'activo_fijo'>('all');

    const extraerLista = (res: any) => {
        const base = res?.data || res;
        if (Array.isArray(base)) return base;
        if (base?.results && Array.isArray(base.results)) return base.results;
        return [];
    };

    // 🛑 FILTRO POR PRIMERA LETRA 🛑
    const productosFiltrados = productos.filter(p => 
        p.nombre?.toLowerCase().startsWith(searchTerm.toLowerCase())
    );

    const handleViewReason = (reason: string) => {
        setReasonText(reason);
        setShowReasonModal(true);
    };

    const handleEditClick = (product: Producto) => {
        setSelectedProduct(product); 
        setShowForm(true); 
    };

    const handleDeleteClick = async (productId: number | undefined, activo: boolean) => {
        if (activo) {
            alert("No se puede eliminar un ítem activo.");
            return;
        }
        if (!window.confirm("¿Desea eliminar este producto?")) return;
        try {
            await api.delete(`/productos/${productId}/`);
            fetchData();
        } catch (err) { alert("Error al eliminar"); }
    };

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        try {
            const resInv = await api.get<InversionResponse>('/productos/inversion-total/');
            if (resInv && resInv.data) {
                const val = resInv.data.inversion_total_mp;
                setTotalInversion(typeof val === 'string' ? parseFloat(val) : val);
            }

            let url = '/productos/';
            if (filterType !== 'all') url += `?tipo=${filterType}`;
            const resProd = await api.get<PaginatedResponse<Producto>>(url); 
            setProductos(extraerLista(resProd).sort((a: any, b: any) => a.id - b.id));
        } catch (error) { 
            console.error(error);
        } finally { setIsLoading(false); }
    }, [filterType]);

    useEffect(() => { fetchData(); }, [fetchData]);

    return (
        <div className="w-full min-h-screen p-3 md:p-10 bg-slate-50 dark:bg-slate-950 transition-all duration-300">
            
            {/* --- HEADER --- */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div className="w-full md:w-auto">
                    <h1 className="text-2xl md:text-3xl font-black text-slate-800 dark:text-white tracking-tighter uppercase italic text-left">Módulo de Productos</h1>
                    <p className="text-blue-600 dark:text-blue-400 font-bold uppercase text-[9px] md:text-[10px] tracking-widest mt-1 text-left">Gestión de Stock e Inventario</p>
                </div>
                <button 
                    onClick={() => { setSelectedProduct(null); setShowForm(true); }}
                    className="w-full md:w-auto flex justify-center items-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg active:scale-95"
                >
                    <Plus size={18} /> Nuevo Producto
                </button>
            </div>

            {/* --- FILTROS --- */}
            <div className="bg-white dark:bg-slate-900 p-4 md:p-5 rounded-[24px] md:rounded-[28px] border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row gap-4 items-center mb-6 md:mb-8 text-left">
                <div className="relative w-full md:flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                        type="text"
                        placeholder="Buscar por letra inicial..."
                        className="w-full pl-12 pr-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl md:rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 font-bold text-sm text-slate-700 dark:text-white"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                
                <div className="flex items-center gap-2 w-full md:w-auto">
                    <select 
                        className="flex-1 md:flex-none bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 px-4 py-3 rounded-xl md:rounded-2xl font-black text-[10px] uppercase tracking-widest text-slate-600 dark:text-slate-200 outline-none"
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value as any)}
                    >
                        <option value="all">Ver Todos</option>
                        <option value="producto">Venta</option>
                        <option value="insumo">Insumo</option>
                    </select>

                    <button onClick={fetchData} className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-xl md:rounded-2xl border border-blue-100 dark:border-blue-900/50 shadow-sm">
                        <RotateCw size={18} className={isLoading ? 'animate-spin' : ''} />
                    </button>
                </div>
            </div>

            {/* --- CARD INVERSIÓN --- */}
            <div className="bg-white dark:bg-blue-600 rounded-[28px] md:rounded-[35px] p-6 md:p-8 mb-6 md:mb-10 text-slate-800 dark:text-white shadow-xl flex flex-col md:flex-row justify-between items-center gap-4 md:gap-6 border border-slate-100 dark:border-blue-500 text-left">
                <div className="flex items-center gap-4 w-full md:w-auto">
                    <div className="p-3 md:p-4 bg-blue-50 dark:bg-white/10 rounded-2xl md:rounded-3xl text-blue-600 dark:text-white">
                        <FileSpreadsheet size={28} />
                    </div>
                    <div>
                        <p className="text-slate-400 dark:text-blue-100 font-black uppercase text-[8px] md:text-[10px] tracking-[0.2em]">Inversión Total de Stock</p>
                        <h2 className="text-2xl md:text-4xl font-black italic tracking-tighter text-blue-600 dark:text-white">{formatCLP(totalInversion)}</h2>
                    </div>
                </div>
                <button className="w-full md:w-auto px-8 py-3 rounded-2xl font-black text-[10px] md:text-xs uppercase tracking-widest transition-all shadow-md bg-white dark:bg-slate-950 text-blue-600 dark:text-white border border-blue-100 dark:border-slate-800 hover:bg-blue-50 dark:hover:bg-black">
                    <span className="flex items-center gap-2 justify-center"><FileSpreadsheet size={16}/> Exportar Excel</span>
                </button>
            </div>

            {/* --- TABLA --- */}
            <div className="bg-white dark:bg-slate-900 rounded-[24px] md:rounded-[40px] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden text-left">
                <div className="overflow-x-auto scrollbar-hide">
                    <table className="w-full text-left border-collapse min-w-[700px] md:min-w-full">
                        <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-[10px] font-black uppercase tracking-[0.15em] border-b border-slate-100 dark:border-slate-800">
                                <th className="px-5 md:px-8 py-4 md:py-5 font-black">Estado</th>
                                <th className="px-5 md:px-8 py-4 md:py-5 font-black">Producto / SKU</th>
                                <th className="px-5 md:px-8 py-4 md:py-5 font-black">Categoría</th>
                                <th className="px-5 md:px-8 py-4 md:py-5 text-right font-black">Precio Ref.</th>
                                <th className="px-5 md:px-8 py-4 md:py-5 text-center font-black">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                            {productosFiltrados.map((product) => (
                                <tr key={product.id} className="hover:bg-blue-50/30 dark:hover:bg-slate-800/40 transition-colors italic group">
                                    <td className="px-5 md:px-8 py-4">
                                        {product.estado_activo ? (
                                            <span className="px-3 py-1 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 rounded-full text-[8px] font-black uppercase border border-emerald-100 dark:border-emerald-900/50">Activo</span>
                                        ) : (
                                            <button 
                                                onClick={() => handleViewReason(product.motivo_desactivacion || 'No especificado')}
                                                className="px-3 py-1 bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400 rounded-full text-[8px] font-black uppercase border border-red-100 dark:border-red-900/50 underline decoration-dotted"
                                            >
                                                Inactivo
                                            </button>
                                        )}
                                    </td>
                                    <td className="px-5 md:px-8 py-4">
                                        <div className="font-black text-slate-700 dark:text-slate-200 uppercase text-[11px] md:text-xs group-hover:text-blue-600">{product.nombre}</div>
                                        <div className="text-[8px] text-slate-400 font-bold uppercase tracking-tighter">SKU: #{product.id}</div>
                                    </td>
                                    <td className="px-5 md:px-8 py-4">
                                        <span className="text-slate-400 font-bold text-[9px] md:text-[10px] uppercase bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded-md border border-slate-100 dark:border-slate-700">{product.categoria_nombre || 'General'}</span>
                                    </td>
                                    <td className="px-5 md:px-8 py-4 text-right font-black text-blue-500 dark:text-blue-400 text-xs md:text-sm">
                                        {formatCLP((product as any).precio_referencial || 0)}
                                    </td>
                                    <td className="px-5 md:px-8 py-4 text-center">
                                        <div className="flex justify-center gap-2 md:gap-3">
                                            <button onClick={() => handleEditClick(product)} className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-xl transition-all"><Edit3 size={16} /></button>
                                            <button onClick={() => handleDeleteClick(product.id, !!product.estado_activo)} className={`p-2 rounded-xl transition-all ${product.estado_activo ? 'text-slate-200' : 'text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30'}`}><Trash2 size={16} /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* --- MODAL FORMULARIO --- */}
            {showForm && (
                <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-2 md:p-4">
                    <div className="bg-white dark:bg-slate-900 w-full max-w-4xl max-h-[95vh] overflow-y-auto rounded-[32px] md:rounded-[40px] shadow-2xl relative border border-slate-200 dark:border-slate-800">
                        <ProductForm
                            onSuccessfulSubmit={() => { setShowForm(false); fetchData(); }}
                            onClose={() => setShowForm(false)} 
                            initialData={selectedProduct}
                        />
                    </div>
                </div>
            )}

            {/* ✅ MODAL MOTIVO DE BAJA (RESTAURADO Y CORREGIDO) ✅ */}
            {showReasonModal && (
                <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[9999] flex items-center justify-center p-4" onClick={() => setShowReasonModal(false)}>
                    <div className="bg-white dark:bg-slate-900 p-8 md:p-10 rounded-[40px] max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700 relative text-left" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center gap-4 text-red-500 mb-6 font-black uppercase tracking-tighter italic text-xl">
                            <AlertCircle size={32} /> Motivo de Baja
                        </div>
                        <div className="text-slate-600 dark:text-slate-300 font-bold italic leading-relaxed bg-slate-50 dark:bg-slate-800 p-6 rounded-[24px] border border-slate-100 dark:border-slate-800 min-h-[100px]">
                            {reasonText || "No hay un motivo registrado para la desactivación de este producto."}
                        </div>
                        <button 
                            onClick={() => setShowReasonModal(false)}
                            className="w-full mt-8 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black py-4 rounded-2xl uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all shadow-xl"
                        >
                            Cerrar Ventana
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProductList;