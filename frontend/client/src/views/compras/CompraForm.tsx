import React, { useState, useEffect, useMemo } from 'react';
import api from '../../api/api';
import { Plus, Trash2, Save, X, Search, Zap, AlertCircle } from 'lucide-react';

interface PaginatedResponse<T> { count: number; results: T[]; }
interface Proveedor { id: number | string; nombre: string; rut?: string; }
interface Producto { id: number | string; nombre: string; stock_actual: number; }
interface CompraFormProps { onClose: () => void; onSuccess: () => void; }

const CompraForm: React.FC<CompraFormProps> = ({ onClose, onSuccess }) => {
    const [proveedores, setProveedores] = useState<Proveedor[]>([]);
    const [productos, setProductos] = useState<Producto[]>([]);
    const [loading, setLoading] = useState(false);
    const [busquedaProv, setBusquedaProv] = useState('');
    const [proveedorId, setProveedorId] = useState('');
    const [fechaCompra, setFechaCompra] = useState(new Date().toISOString().split('T')[0]);
    const [estado, setEstado] = useState<'pendiente' | 'borrador' | 'completada'>('pendiente');
    const [lineas, setLineas] = useState<{producto: string; cantidad: number; precio_unitario: number; }[]>([{ producto: '', cantidad: 1, precio_unitario: 0 }]);

    useEffect(() => {
        const cargarDatos = async () => {
            try {
                const [resProv, resProd] = await Promise.all([
                    api.get<PaginatedResponse<Proveedor> | Proveedor[]>('/proveedores/'),
                    api.get<PaginatedResponse<Producto> | Producto[]>('/productos/')
                ]);
                setProveedores('results' in resProv.data ? resProv.data.results : resProv.data);
                setProductos('results' in resProd.data ? resProd.data.results : resProd.data);
            } catch (error) { console.error(error); }
        };
        cargarDatos();
    }, []);

    const proveedoresFiltrados = useMemo(() => {
        return proveedores.filter(p => p.nombre.toLowerCase().includes(busquedaProv.toLowerCase()));
    }, [proveedores, busquedaProv]);

    const totalCompra = lineas.reduce((acc, item) => acc + (item.cantidad * item.precio_unitario), 0);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!proveedorId || lineas.some(l => !l.producto)) return alert("Complete los datos");
        setLoading(true);
        try {
            await api.post('/compras/', {
                proveedor: parseInt(proveedorId),
                fecha_compra: fechaCompra,
                estado: estado,
                lineas: lineas.map(l => ({ producto: parseInt(l.producto), cantidad: l.cantidad, precio_unitario: l.precio_unitario }))
            });
            onSuccess(); onClose();
        } catch (error) { alert("Error al guardar"); } finally { setLoading(false); }
    };

    const inputClasses = "w-full border-2 border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-2xl p-4 outline-none focus:border-blue-500 font-bold text-slate-700 dark:text-white transition-all italic";
    const labelClasses = "text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest ml-2 mb-1 block";

    return (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex justify-center items-center p-2 md:p-4 z-[9999]">
            <div className="bg-white dark:bg-slate-900 rounded-[35px] md:rounded-[45px] w-full max-w-5xl max-h-[95vh] overflow-hidden shadow-2xl flex flex-col border border-slate-200 dark:border-slate-800 text-left">
                <div className="p-6 md:p-10 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-blue-50/30 dark:bg-blue-500/5">
                    <div>
                        <h2 className="text-2xl font-black text-blue-900 dark:text-blue-400 uppercase italic leading-none">Orden de Suministro</h2>
                        <p className="text-[10px] font-bold text-blue-600 tracking-widest mt-2 uppercase">Entrada de Inventario</p>
                    </div>
                    <button onClick={onClose} className="p-3 hover:bg-red-50 text-red-500 rounded-full transition-all"><X size={28}/></button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 md:p-10 overflow-y-auto space-y-8 scrollbar-hide italic">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-3">
                            <label className={labelClasses}>Proveedor</label>
                            <div className="relative">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                <input type="text" placeholder="Filtrar..." className={`${inputClasses} pl-12 py-3 text-sm`} value={busquedaProv} onChange={e => setBusquedaProv(e.target.value)} />
                            </div>
                            <select required className={`${inputClasses} py-3 text-sm`} value={proveedorId} onChange={e => setProveedorId(e.target.value)}>
                                <option value="" className="dark:bg-slate-900">Elegir proveedor...</option>
                                {proveedoresFiltrados.map(p => <option key={p.id} value={p.id} className="dark:bg-slate-900">{p.nombre}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className={labelClasses}>Estado Operativo</label>
                            <select className={inputClasses} value={estado} onChange={e => setEstado(e.target.value as any)}>
                                <option value="borrador" className="dark:bg-slate-900">Borrador</option>
                                <option value="pendiente" className="dark:bg-slate-900">Pendiente de Recibo</option>
                                <option value="completada" className="dark:bg-slate-900">Completada (Suma Stock)</option>
                            </select>
                        </div>
                        <div>
                            <label className={labelClasses}>Fecha</label>
                            <input type="date" className={`${inputClasses} dark:[color-scheme:dark] [color-scheme:light]`} value={fechaCompra} onChange={e => setFechaCompra(e.target.value)} />
                        </div>
                    </div>

                    <div className="space-y-4">
                        <label className={labelClasses}>Items del Documento</label>
                        <div className="border border-slate-100 dark:border-slate-800 rounded-[30px] overflow-hidden shadow-inner bg-slate-50/50 dark:bg-slate-950/30">
                            <table className="w-full min-w-[700px]">
                                <thead className="bg-slate-100 dark:bg-slate-800 text-[9px] text-slate-400 font-black uppercase tracking-widest">
                                    <tr><th className="p-5 text-left">Insumo</th><th className="p-5 text-center w-24">Cant.</th><th className="p-5 text-right w-36">Costo Unit.</th><th className="p-5 text-right w-36">Subtotal</th><th className="p-5 w-14"></th></tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-bold">
                                    {lineas.map((linea, index) => (
                                        <tr key={index} className="hover:bg-blue-500/5 transition-all">
                                            <td className="p-4"><select required className="w-full bg-transparent font-black text-slate-700 dark:text-slate-200 outline-none text-xs uppercase" value={linea.producto} onChange={e => {const n=[...lineas]; n[index].producto=e.target.value; setLineas(n);}}><option value="" className="dark:bg-slate-900">Seleccionar...</option>{productos.map(p=><option key={p.id} value={p.id} className="dark:bg-slate-900">{p.nombre}</option>)}</select></td>
                                            <td className="p-4"><input type="number" min="1" className="w-full text-center bg-blue-50 dark:bg-blue-900/20 rounded-xl p-2 font-black text-blue-600 outline-none" value={linea.cantidad} onChange={e => {const n=[...lineas]; n[index].cantidad=parseFloat(e.target.value); setLineas(n);}} /></td>
                                            <td className="p-4"><input type="number" className="w-full text-right bg-transparent outline-none text-slate-400" value={linea.precio_unitario} onChange={e => {const n=[...lineas]; n[index].precio_unitario=parseFloat(e.target.value); setLineas(n);}} /></td>
                                            <td className="p-4 text-right font-black text-blue-600 dark:text-blue-400">${(linea.cantidad*linea.precio_unitario).toLocaleString()}</td>
                                            <td className="p-4 text-center"><button type="button" onClick={() => setLineas(lineas.filter((_,i)=>i!==index))} className="text-slate-300 hover:text-red-500"><Trash2 size={18}/></button></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <button type="button" onClick={() => setLineas([...lineas, { producto: '', cantidad: 1, precio_unitario: 0 }])} className="flex items-center gap-2 text-blue-600 font-black text-[9px] uppercase tracking-widest hover:translate-x-2 transition-transform ml-4"><Plus size={16} /> Añadir otro ítem</button>
                    </div>
                </form>

                <div className="p-8 md:p-10 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 flex flex-col md:flex-row justify-between items-center gap-8 italic">
                    <div className="text-left w-full md:w-auto"><p className="text-[9px] text-slate-400 font-black uppercase tracking-[0.3em] mb-1">Costo Total de Inversión</p><p className="text-5xl font-black text-blue-600 tracking-tighter leading-none">${totalCompra.toLocaleString('es-CL')}</p></div>
                    <div className="flex gap-4 w-full md:w-auto">
                        <button onClick={onClose} className="flex-1 px-8 py-4 font-black text-[10px] uppercase text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-[20px] transition-all">Descartar</button>
                        <button onClick={handleSubmit} disabled={loading} className="flex-[2] md:flex-none px-12 py-4 bg-blue-600 hover:bg-blue-700 text-white font-black text-[10px] uppercase tracking-widest rounded-[20px] shadow-2xl active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50">
                            {loading ? 'Procesando...' : <><Save size={18}/> Confirmar Orden</>}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CompraForm;