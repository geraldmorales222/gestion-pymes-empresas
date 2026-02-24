import React, { useState, useEffect } from 'react';
import api from '../../api/api'; 
import { Producto, Bodega } from '../../api/api'; 
import { Save, X, Database, ShieldAlert, BarChart, Info } from 'lucide-react';

const MAX_INTEGER_DIGITS = 13; 

interface StockFormProps {
    onSuccessfulSubmit: () => void;
    onClose: () => void;
    initialData: Producto | null;
}

const formatCLP = (value: number | string): string => {
    let numericValue = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(numericValue)) numericValue = 0;
    return new Intl.NumberFormat('es-CL', {
        style: 'currency', currency: 'CLP', minimumFractionDigits: 0
    }).format(numericValue);
};

const StockForm: React.FC<StockFormProps> = ({ onSuccessfulSubmit, onClose, initialData }) => { 
    const isAdjustMode = (initialData as any)?.isAdjustingStock === true; 
    const isAdjustMinStockMode = (initialData as any)?.isAdjustingMinStock === true;
    const isAdjustStatusMode = (initialData as any)?.isAdjustingStatus === true;
    
    const [formData, setFormData] = useState<any>(initialData || {});
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    
    const inputClasses = "w-full px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 dark:text-white transition-all font-bold text-sm";
    const labelClasses = "block text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase mb-1.5 ml-1 tracking-[0.1em]";

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        let newValue: any = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
        
        if (['stock_actual', 'stock_minimo'].includes(name)) {
            newValue = parseFloat(value) || 0;
        }

        setFormData((prev: any) => ({ ...prev, [name]: newValue }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const confirmar = window.confirm("¿Confirmar los cambios en el inventario?");
        if (!confirmar) return;

        setIsSubmitting(true);
        try {
            await api.patch(`/productos/${initialData?.id}/`, {
                stock_actual: formData.stock_actual,
                stock_minimo: formData.stock_minimo,
                estado_activo: formData.estado_activo,
                motivo_desactivacion: formData.motivo_desactivacion,
            });
            onSuccessfulSubmit();
        } catch (err) { setError("Error al guardar el ajuste."); }
        finally { setIsSubmitting(false); }
    };

    return (
        <div className="bg-white dark:bg-slate-900 p-6 md:p-10">
            <div className="flex justify-between items-center mb-8 border-b border-slate-100 dark:border-slate-800 pb-6">
                <div>
                    <h3 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tighter italic flex items-center gap-2">
                        <BarChart className="text-blue-500" size={24}/> Ajuste de Stock
                    </h3>
                    <p className="text-[10px] font-black text-slate-400 uppercase mt-1 tracking-widest">
                        Item: {initialData?.nombre}
                    </p>
                </div>
                <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-400 transition-colors"><X size={24} /></button>
            </div>

            {error && <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl font-bold text-xs border border-red-100 italic">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-8 text-left">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Columna Cantidades */}
                    <div className="space-y-5 bg-slate-50 dark:bg-slate-800/40 p-6 rounded-[28px] border border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2 text-slate-400 font-black uppercase text-[9px] tracking-widest mb-2"><Database size={14}/> Control de Cantidades</div>
                        <div>
                            <label className={labelClasses}>Stock Actual</label>
                            <input type="number" name="stock_actual" value={formData.stock_actual} onChange={handleChange} className={`${inputClasses} border-blue-500 focus:ring-blue-600 text-lg`} step="0.01" required />
                        </div>
                        <div>
                            <label className={labelClasses}>Stock Mínimo (Alerta)</label>
                            <input type="number" name="stock_minimo" value={formData.stock_minimo} onChange={handleChange} className={inputClasses} step="0.01" required />
                        </div>
                    </div>

                    {/* Columna Estado */}
                    <div className="space-y-5 bg-slate-50 dark:bg-slate-800/40 p-6 rounded-[28px] border border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2 text-slate-400 font-black uppercase text-[9px] tracking-widest mb-2"><ShieldAlert size={14}/> Estado de Disponibilidad</div>
                        <div className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700">
                            <input type="checkbox" name="estado_activo" checked={formData.estado_activo} onChange={handleChange} className="w-6 h-6 rounded-lg text-emerald-500 focus:ring-emerald-500" />
                            <span className="text-xs font-black text-slate-700 dark:text-slate-200 uppercase">Ítem Activo</span>
                        </div>
                        {!formData.estado_activo && (
                            <div>
                                <label className={labelClasses}>Motivo de Baja</label>
                                <textarea name="motivo_desactivacion" value={formData.motivo_desactivacion} onChange={handleChange} className={`${inputClasses} bg-red-50/30 border-red-200`} rows={2} required />
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer Solo Lectura */}
                <div className="p-5 bg-blue-50 dark:bg-blue-900/10 rounded-2xl flex justify-around items-center border border-blue-100 dark:border-blue-900/30">
                    <div className="text-center">
                        <p className="text-[8px] font-black text-blue-400 uppercase">Unidad</p>
                        <p className="text-xs font-bold text-slate-600 dark:text-slate-300">{initialData?.unidad_medida}</p>
                    </div>
                    <div className="w-px h-8 bg-blue-200 dark:bg-blue-800"></div>
                    <div className="text-center">
                        <p className="text-[8px] font-black text-blue-400 uppercase">Costo Unitario</p>
                        <p className="text-xs font-bold text-slate-600 dark:text-slate-300">{formatCLP(initialData?.costo_unitario || 0)}</p>
                    </div>
                </div>

                <div className="flex flex-col md:flex-row justify-end gap-4 pt-4">
                    <button type="button" onClick={onClose} className="px-8 py-3 bg-slate-100 dark:bg-slate-800 text-slate-500 font-black rounded-2xl uppercase text-[10px] tracking-widest hover:bg-slate-200">Cancelar</button>
                    <button type="submit" disabled={isSubmitting} className="flex justify-center items-center gap-2 px-10 py-3 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl uppercase text-[10px] tracking-widest shadow-xl shadow-blue-500/20 active:scale-95 transition-all">
                        <Save size={16} /> {isSubmitting ? 'Guardando...' : 'Confirmar Ajustes'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default StockForm;