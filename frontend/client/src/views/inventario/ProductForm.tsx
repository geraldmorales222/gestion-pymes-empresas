import React, { useState, useEffect } from 'react';
import api from '../../api/api'; 
import { 
    Producto, 
    Categoria, 
    Proveedor,
    PaginatedResponse 
} from '../../api/api'; 
import { Save, X, Package, Truck, AlertCircle, Calendar as CalendarIcon, DollarSign, Database } from 'lucide-react';

const PRODUCTO_CATEGORY_NAME = "Producto"; 
const MAX_INTEGER_DIGITS = 13; 

interface ProductFormProps { 
    onSuccessfulSubmit: () => void; 
    onClose: () => void; 
    initialData: Producto | null; 
}

interface ProductFormState { 
    nombre: string;
    codigo_barra: string; 
    tipo: 'insumo' | 'producto' | 'activo_fijo' | ''; 
    unidad_medida: string;
    stock_actual: number;
    stock_minimo: number;
    costo_unitario: number;
    precio_referencial: number; 
    categoria: number | ''; 
    proveedor_principal: number | ''; 
    estado_activo: boolean; 
    motivo_desactivacion: string; 
    ultima_fecha_compra?: string; 
    ultimo_precio_compra: number;
}

const initialFormData: ProductFormState = { 
    nombre: '', codigo_barra: '', tipo: 'producto', unidad_medida: '',
    stock_actual: 0, stock_minimo: 0, costo_unitario: 0, precio_referencial: 0, 
    categoria: '', proveedor_principal: '', estado_activo: true, 
    motivo_desactivacion: '', ultima_fecha_compra: '', ultimo_precio_compra: 0,
};

const mapInitialDataToFormState = (data: Producto): ProductFormState => ({
    nombre: data.nombre,
    codigo_barra: (data as any).codigo_barra || '', 
    tipo: (data as any).tipo || 'insumo', 
    unidad_medida: data.unidad_medida,
    stock_actual: parseFloat(String(data.stock_actual)) || 0,
    stock_minimo: parseFloat(String(data.stock_minimo)) || 0,
    costo_unitario: parseFloat(String(data.costo_unitario)) || 0,
    precio_referencial: parseFloat(String((data as any).precio_referencial || 0)) || 0, 
    ultima_fecha_compra: data.ultima_fecha_compra ? data.ultima_fecha_compra.split('T')[0] : '',
    ultimo_precio_compra: parseFloat(String((data as any).ultimo_precio_compra || 0)) || 0,
    motivo_desactivacion: data.motivo_desactivacion || '',
    categoria: (data.categoria || '') as number | '', 
    proveedor_principal: (data.proveedor_principal || '') as number | '', 
    estado_activo: data.estado_activo,
});

const ProductForm: React.FC<ProductFormProps> = ({ onSuccessfulSubmit, onClose, initialData }) => { 
    const isEditMode = initialData !== null && initialData.id !== undefined;
    const [formData, setFormData] = useState<ProductFormState>(
        initialData ? mapInitialDataToFormState(initialData) : initialFormData
    );
    const [categorias, setCategorias] = useState<Categoria[]>([]);
    const [proveedores, setProveedores] = useState<Proveedor[]>([]); 
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [isLoadingData, setIsLoadingData] = useState<boolean>(true);

    useEffect(() => {
        const loadMasterData = async () => {
            setIsLoadingData(true);
            try {
                const [provRes, catRes] = await Promise.all([
                    api.get<PaginatedResponse<Proveedor> | Proveedor[]>('/proveedores/'), 
                    api.get<PaginatedResponse<Categoria> | Categoria[]>('/categorias/'), 
                ]);
                
                const rawProvs = (provRes.data as any).results || provRes.data;
                const rawCats = (catRes.data as any).results || catRes.data;
                setProveedores(rawProvs);
                setCategorias(rawCats);

                const productCategory = rawCats.find((cat: any) => cat.nombre === PRODUCTO_CATEGORY_NAME);
                if (!isEditMode && productCategory) {
                    setFormData(prev => ({ ...prev, categoria: productCategory.id! }));
                }
            } catch (err) {
                setStatusMessage("🛑 Error al cargar datos maestros.");
            } finally {
                setIsLoadingData(false);
            }
        };
        loadMasterData();
    }, [isEditMode]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        if (type === 'checkbox') {
            const isChecked = (e.target as HTMLInputElement).checked;
            setFormData(prev => ({ ...prev, [name]: isChecked, motivo_desactivacion: isChecked ? '' : prev.motivo_desactivacion }));
            return;
        }

        const isNumeric = ['stock_actual', 'stock_minimo', 'costo_unitario', 'precio_referencial', 'ultimo_precio_compra'].includes(name);
        setFormData(prev => ({
            ...prev,
            [name]: isNumeric ? (parseFloat(value) || 0) : value
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.estado_activo && !formData.motivo_desactivacion.trim()) {
            return setStatusMessage("⚠️ Debe especificar un motivo de desactivación.");
        }

        setIsSubmitting(true);
        try {
            const url = isEditMode ? `/productos/${initialData!.id}/` : '/productos/';
            const method = isEditMode ? 'put' : 'post';
            await api[method](url, {
                ...formData,
                categoria: formData.categoria || null,
                proveedor_principal: formData.proveedor_principal || null
            });
            onSuccessfulSubmit();
        } catch (error: any) {
            setStatusMessage(`🛑 Error: ${error.response?.data?.detail || "Error de servidor"}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoadingData) return <div className="p-10 text-center font-black animate-pulse text-slate-500">CARGANDO FORMULARIO...</div>;

    // ✅ CLASES CORREGIDAS: Forzamos el color del texto para el modo claro/oscuro
    const inputClasses = "w-full px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 dark:text-white transition-all font-bold text-sm";
    const labelClasses = "block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase mb-1.5 ml-1 tracking-wider";
    const optionClasses = "bg-white dark:bg-slate-900 text-slate-800 dark:text-white font-medium";

    return (
        <div className="bg-white dark:bg-slate-900 p-6 md:p-10 transition-colors duration-300">
            <div className="flex justify-between items-center mb-8 border-b border-slate-100 dark:border-slate-800 pb-6">
                <div>
                    <h3 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tighter italic">
                        {isEditMode ? '✍️ Editar Producto' : '➕ Nuevo Producto'}
                    </h3>
                    <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest mt-1">Configuración completa de ítem</p>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-400 transition-colors"><X size={24} /></button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8 text-left">
                {/* SECCIÓN 1: IDENTIFICACIÓN */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 dark:bg-slate-800/40 p-6 rounded-[28px] border border-slate-100 dark:border-slate-800">
                    <div className="md:col-span-2 flex items-center gap-2 text-slate-400 font-black uppercase text-[10px] tracking-[0.2em] mb-2">
                        <Database size={14} /> Identificación
                    </div>
                    <div>
                        <label className={labelClasses}>Nombre</label>
                        <input type="text" name="nombre" value={formData.nombre} onChange={handleChange} required className={inputClasses} placeholder="Ej: Jamón Colonial 500g" />
                    </div>
                    <div>
                        <label className={labelClasses}>Código de Barra / SKU</label>
                        <input type="text" name="codigo_barra" value={formData.codigo_barra} onChange={handleChange} className={inputClasses} placeholder="Opcional" />
                    </div>
                    <div>
                        <label className={labelClasses}>Tipo de Ítem</label>
                        <select name="tipo" value={formData.tipo} onChange={handleChange} required className={inputClasses}>
                            <option value="producto" className={optionClasses}>Producto Terminado (Venta)</option>
                            <option value="insumo" className={optionClasses}>Insumo / Materia Prima</option>
                            <option value="activo_fijo" className={optionClasses}>Activo Fijo</option>
                        </select>
                    </div>
                    <div>
                        <label className={labelClasses}>Unidad de Medida</label>
                        <input type="text" name="unidad_medida" value={formData.unidad_medida} onChange={handleChange} required className={inputClasses} placeholder="Unidad, Kg, Litro..." />
                    </div>
                </div>

                {/* SECCIÓN 2: VALORES Y STOCK */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 dark:bg-slate-800/40 p-6 rounded-[28px] border border-slate-100 dark:border-slate-800">
                    <div className="md:col-span-2 flex items-center gap-2 text-slate-400 font-black uppercase text-[10px] tracking-[0.2em] mb-2">
                        <DollarSign size={14} /> Valores y Existencias
                    </div>
                    <div>
                        <label className={labelClasses}>Costo Unitario Neto ($)</label>
                        <input type="number" name="costo_unitario" value={formData.costo_unitario} onChange={handleChange} required className={inputClasses} />
                    </div>
                    <div>
                        <label className={labelClasses}>Precio Venta Referencial ($)</label>
                        <input type="number" name="precio_referencial" value={formData.precio_referencial} onChange={handleChange} required className={`${inputClasses} text-blue-600 dark:text-blue-400 font-black`} />
                    </div>
                    <div>
                        <label className={labelClasses}>Stock Actual</label>
                        <input type="number" name="stock_actual" value={formData.stock_actual} onChange={handleChange} className={inputClasses} disabled={!isEditMode} />
                        {!isEditMode && <p className="text-[9px] text-slate-400 mt-1 font-bold italic">* Se inicia en 0 al crear</p>}
                    </div>
                    <div>
                        <label className={labelClasses}>Stock Mínimo (Alerta)</label>
                        <input type="number" name="stock_minimo" value={formData.stock_minimo} onChange={handleChange} className={inputClasses} />
                    </div>
                </div>

                {/* SECCIÓN 3: CONTROL Y PROVEEDOR */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 dark:bg-slate-800/40 p-6 rounded-[28px] border border-slate-100 dark:border-slate-800">
                    <div className="md:col-span-2 flex items-center gap-2 text-slate-400 font-black uppercase text-[10px] tracking-[0.2em] mb-2">
                        <Truck size={14} /> Gestión de Suministro
                    </div>
                    <div>
                        <label className={labelClasses}>Proveedor Principal</label>
                        <select name="proveedor_principal" value={formData.proveedor_principal} onChange={handleChange} className={inputClasses}>
                            <option value="" className={optionClasses}>Seleccione un proveedor</option>
                            {proveedores.map(p => (
                                <option key={p.id} value={p.id} className={optionClasses}>
                                    {p.nombre}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="relative">
                        <label className={labelClasses}>Última Fecha de Compra</label>
                        <div className="relative">
                            <CalendarIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                            <input 
                                type="date" 
                                name="ultima_fecha_compra" 
                                value={formData.ultima_fecha_compra} 
                                onChange={handleChange} 
                                className={`${inputClasses} pl-12 dark:[color-scheme:dark] [color-scheme:light]`} 
                            />
                        </div>
                    </div>
                    <div>
                        <label className={labelClasses}>Último Precio Compra ($)</label>
                        <input type="number" name="ultimo_precio_compra" value={formData.ultimo_precio_compra} onChange={handleChange} className={inputClasses} />
                    </div>
                    <div className="flex items-end pb-3 ml-1">
                        <label className="flex items-center gap-3 cursor-pointer group">
                            <input type="checkbox" name="estado_activo" checked={formData.estado_activo} onChange={handleChange} className="w-6 h-6 rounded-lg border-slate-300 dark:border-slate-600 text-emerald-500 focus:ring-emerald-500 transition-all cursor-pointer" />
                            <span className="text-xs font-black text-slate-700 dark:text-slate-200 uppercase tracking-tighter">Ítem Disponible para Uso</span>
                        </label>
                    </div>
                </div>

                {/* MOTIVO DESACTIVACIÓN */}
                {!formData.estado_activo && (
                    <div className="p-6 bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-[28px] animate-in fade-in slide-in-from-top-2">
                        <label className="block text-[10px] font-black text-red-500 uppercase mb-2 ml-1 tracking-widest">Motivo de Baja / Inactividad</label>
                        <textarea name="motivo_desactivacion" value={formData.motivo_desactivacion} onChange={handleChange} rows={2} required className="w-full px-4 py-3 bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/30 rounded-xl outline-none focus:ring-2 focus:ring-red-500 text-red-700 dark:text-red-400 font-bold" placeholder="Escriba el motivo aquí..." />
                    </div>
                )}

                {/* BOTONES */}
                <div className="flex flex-col md:flex-row justify-end gap-4 pt-8 border-t border-slate-100 dark:border-slate-800">
                    <button type="button" onClick={onClose} className="px-8 py-4 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-black rounded-2xl uppercase text-[10px] tracking-widest hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">
                        Cancelar
                    </button>
                    <button type="submit" disabled={isSubmitting} className="flex justify-center items-center gap-2 px-12 py-4 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl uppercase text-[10px] tracking-widest shadow-xl shadow-blue-500/20 active:scale-95 transition-all">
                        <Save size={16} /> {isSubmitting ? 'Guardando...' : 'Procesar Registro'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ProductForm;