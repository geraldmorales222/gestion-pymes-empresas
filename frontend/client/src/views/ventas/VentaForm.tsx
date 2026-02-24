import React, { useState, useEffect, useMemo } from 'react';
import api from '../../api/api';
import { Plus, Trash2, Save, X, Search, Zap, User } from 'lucide-react';

interface PaginatedResponse<T> { count: number; results: T[]; }
interface Cliente { id: number; nombre: string; rut: string; }
interface Producto { id: number; nombre: string; stock_actual: number; precio_referencial: number; }
interface VentaFormProps { onClose: () => void; onSuccess: () => void; }
interface ClienteNRResponse { cliente: Cliente; mensaje: string; }

const VentaForm: React.FC<VentaFormProps> = ({ onClose, onSuccess }) => {
    const [clientes, setClientes] = useState<Cliente[]>([]);
    const [productos, setProductos] = useState<Producto[]>([]);
    const [loading, setLoading] = useState(false);
    const [statusMsg, setStatusMsg] = useState<string | null>(null);
    
    // Estados para el buscador de clientes
    const [busquedaCliente, setBusquedaCliente] = useState('');
    const [clienteId, setClienteId] = useState('');
    
    const [fechaVenta, setFechaVenta] = useState(new Date().toISOString().split('T')[0]);
    const [metodoPago, setMetodoPago] = useState('efectivo');
    const [lineas, setLineas] = useState<{producto: string; cantidad: number; precio_unitario: number; stock_disp?: number; }[]>([{ producto: '', cantidad: 1, precio_unitario: 0 }]);

    useEffect(() => {
        const cargarMaestros = async () => {
            try {
                const [resCli, resProd] = await Promise.all([
                    api.get<PaginatedResponse<Cliente> | Cliente[]>('/clientes/'),
                    api.get<PaginatedResponse<Producto> | Producto[]>('/productos/')
                ]);
                setClientes('results' in resCli.data ? resCli.data.results : resCli.data);
                setProductos('results' in resProd.data ? resProd.data.results : resProd.data);
            } catch (e) { console.error(e); }
        };
        cargarMaestros();
    }, []);

    // Lógica del Buscador de Clientes (Filtro por iniciales)
    const clientesFiltrados = useMemo(() => {
        return clientes.filter(c => 
            c.nombre.toLowerCase().includes(busquedaCliente.toLowerCase()) ||
            c.rut.toLowerCase().includes(busquedaCliente.toLowerCase())
        );
    }, [clientes, busquedaCliente]);

    const seleccionarClienteNR = async () => {
        try {
            const res = await api.get<ClienteNRResponse>('/clientes/obtener-o-crear-nr/');
            const c = res.data.cliente;
            setClientes(prev => prev.some(x => x.id === c.id) ? prev : [...prev, c]);
            setClienteId(c.id.toString());
            setBusquedaCliente(c.nombre);
            setStatusMsg("✅ Público General");
            setTimeout(() => setStatusMsg(null), 3000);
        } catch (e) { console.error(e); }
    };

    const actualizarLinea = (index: number, campo: string, valor: any) => {
        const nuevas = [...lineas];
        if (campo === 'producto') {
            const p = productos.find(prod => prod.id === parseInt(valor));
            nuevas[index] = { ...nuevas[index], producto: valor, precio_unitario: p?.precio_referencial || 0, stock_disp: p?.stock_actual };
        } else nuevas[index] = { ...nuevas[index], [campo]: valor };
        setLineas(nuevas);
    };

    const totalVenta = lineas.reduce((acc, l) => acc + (l.cantidad * l.precio_unitario), 0);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if(!clienteId) { alert("Debe seleccionar un cliente"); return; }
        setLoading(true);
        try {
            const payload = {
                cliente: parseInt(clienteId),
                fecha_venta: fechaVenta,
                monto_total: parseFloat(totalVenta.toFixed(2)),
                metodo_pago: metodoPago,
                estado: 'completada',
                lineas: lineas.map(l => ({ producto: parseInt(l.producto), cantidad: l.cantidad, precio_unitario: l.precio_unitario }))
            };
            await api.post('/ventas/', payload);
            onSuccess(); onClose();
        } catch (error: any) { alert("Error al procesar venta"); } finally { setLoading(false); }
    };

    const inputClasses = "w-full border-2 border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-2xl p-4 outline-none focus:border-emerald-500 font-bold text-slate-700 dark:text-white transition-all";
    const labelClasses = "text-[9px] font-black uppercase text-slate-400 dark:text-slate-500 tracking-widest ml-2 mb-1 block";

    return (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex justify-center items-center p-2 md:p-4 z-[9999]">
            <div className="bg-white dark:bg-slate-900 rounded-[35px] md:rounded-[45px] w-full max-w-5xl max-h-[95vh] overflow-hidden shadow-2xl flex flex-col border border-slate-200 dark:border-slate-800 text-left">
                
                {/* HEADER */}
                <div className="p-6 md:p-10 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-emerald-50/30 dark:bg-emerald-500/5">
                    <div>
                        <h2 className="text-2xl font-black text-emerald-900 dark:text-emerald-400 uppercase italic leading-none">Punto de Venta</h2>
                        <p className="text-[10px] font-bold text-emerald-600 tracking-widest mt-2 uppercase">Registro de Operación</p>
                    </div>
                    <button onClick={onClose} className="p-3 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 rounded-full transition-all"><X size={28}/></button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 md:p-10 overflow-y-auto space-y-8 scrollbar-hide">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        
                        {/* COLUMNA CLIENTE CON BUSCADOR */}
                        <div className="md:col-span-1 space-y-3">
                            <div>
                                <label className={labelClasses}>Buscar Cliente</label>
                                <div className="relative">
                                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                    <input 
                                        type="text" 
                                        placeholder="Escribe iniciales..."
                                        className={`${inputClasses} pl-12 py-3 text-sm`}
                                        value={busquedaCliente}
                                        onChange={(e) => setBusquedaCliente(e.target.value)}
                                    />
                                </div>
                            </div>
                            
                            <div>
                                <label className={labelClasses}>Seleccionar</label>
                                <select required className={`${inputClasses} py-3 text-sm`} value={clienteId} onChange={e => setClienteId(e.target.value)}>
                                    <option value="" className="dark:bg-slate-900">-- Resultados ({clientesFiltrados.length}) --</option>
                                    {clientesFiltrados.map(c => <option key={c.id} value={c.id} className="dark:bg-slate-900">{c.nombre} ({c.rut})</option>)}
                                </select>
                            </div>

                            <button 
                                type="button" 
                                onClick={seleccionarClienteNR} 
                                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all active:scale-95
                                        
                                        bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-600 hover:text-white
                                        
                                        dark:bg-emerald-500/10 dark:text-emerald-400 dark:border dark:border-emerald-500/20 dark:hover:bg-emerald-500 dark:hover:text-white"
                            >
                                <Zap size={14} fill="currentColor" /> Cliente N/A (Venta Rápida)
                            </button>
                        </div>

                        {/* COLUMNA MEDIO PAGO */}
                        <div>
                            <label className={labelClasses}>Medio de Pago</label>
                            <select className={inputClasses} value={metodoPago} onChange={e => setMetodoPago(e.target.value)}>
                                <option value="efectivo" className="dark:bg-slate-900">Efectivo</option>
                                <option value="transferencia" className="dark:bg-slate-900">Transferencia</option>
                                <option value="tarjeta" className="dark:bg-slate-900">Tarjeta</option>
                                <option value="credito" className="dark:bg-slate-900">Crédito Empresa</option>
                            </select>
                        </div>

                        {/* COLUMNA FECHA (Icono arreglado) */}
                        <div>
                            <label className={labelClasses}>Fecha Contable</label>
                            <div className="relative">
                                <input 
                                    type="date" 
                                    className={`${inputClasses} dark:[color-scheme:dark] [color-scheme:light] cursor-pointer`} 
                                    value={fechaVenta} 
                                    onChange={e => setFechaVenta(e.target.value)} 
                                />
                            </div>
                        </div>
                    </div>

                    {/* TABLA DE PRODUCTOS */}
                    <div className="space-y-4">
                        <div className="flex justify-between items-center px-2">
                            <label className="text-[10px] font-black uppercase text-emerald-600 tracking-[0.2em]">Items del Carrito</label>
                            {statusMsg && <span className="text-[10px] font-bold text-emerald-500 animate-bounce">{statusMsg}</span>}
                        </div>
                        
                        <div className="border border-slate-100 dark:border-slate-800 rounded-[30px] overflow-hidden shadow-inner bg-slate-50/50 dark:bg-slate-950/30">
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[700px]">
                                    <thead className="bg-slate-100 dark:bg-slate-800 text-[9px] text-slate-400 font-black uppercase tracking-widest">
                                        <tr>
                                            <th className="p-5 text-left">Producto / Existencia</th>
                                            <th className="p-5 text-center w-24">Cant.</th>
                                            <th className="p-5 text-right w-36">Unitario</th>
                                            <th className="p-5 text-right w-36">Subtotal</th>
                                            <th className="p-5 w-14"></th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-bold italic">
                                        {lineas.map((linea, index) => (
                                            <tr key={index} className="hover:bg-emerald-500/5 transition-all group">
                                                <td className="p-4">
                                                    <select required className="w-full bg-transparent font-black text-slate-700 dark:text-slate-200 outline-none text-xs uppercase" value={linea.producto} onChange={e => actualizarLinea(index, 'producto', e.target.value)}>
                                                        <option value="" className="dark:bg-slate-900 italic">Elegir producto...</option>
                                                        {productos.map(p => <option key={p.id} value={p.id} className="dark:bg-slate-900">{p.nombre}</option>)}
                                                    </select>
                                                    {linea.stock_disp !== undefined && <p className={`text-[8px] mt-1 ${linea.stock_disp <= 0 ? 'text-red-500' : 'text-emerald-500'}`}>Stock: {linea.stock_disp}</p>}
                                                </td>
                                                <td className="p-4 text-center">
                                                    <input type="number" min="1" className="w-full text-center bg-emerald-50 dark:bg-emerald-900/20 rounded-xl p-2 font-black text-emerald-600 outline-none border border-transparent focus:border-emerald-500 transition-all" value={linea.cantidad} onChange={e => actualizarLinea(index, 'cantidad', parseFloat(e.target.value))} />
                                                </td>
                                                <td className="p-4 text-right text-slate-400 text-xs">${Number(linea.precio_unitario).toLocaleString()}</td>
                                                <td className="p-4 text-right font-black text-emerald-600 dark:text-emerald-400 text-sm italic">${(linea.cantidad * linea.precio_unitario).toLocaleString()}</td>
                                                <td className="p-4 text-center">
                                                    <button type="button" onClick={() => setLineas(lineas.filter((_, i) => i !== index))} className="text-slate-300 hover:text-red-500 transition-all"><Trash2 size={18}/></button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <button type="button" onClick={() => setLineas([...lineas, { producto: '', cantidad: 1, precio_unitario: 0 }])} className="flex items-center gap-2 text-emerald-600 font-black text-[9px] uppercase tracking-widest hover:translate-x-2 transition-transform ml-4">
                            <Plus size={16} /> Añadir otro producto
                        </button>
                    </div>
                </form>

                {/* FOOTER TOTALES */}
                <div className="p-8 md:p-10 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 flex flex-col md:flex-row justify-between items-center gap-8">
                    <div className="text-left w-full md:w-auto">
                        <p className="text-[9px] text-slate-400 font-black uppercase tracking-[0.3em] mb-1">Total a Percibir</p>
                        <p className="text-5xl font-black text-emerald-600 italic tracking-tighter leading-none">${totalVenta.toLocaleString('es-CL')}</p>
                    </div>
                    <div className="flex gap-4 w-full md:w-auto">
                        <button onClick={onClose} className="flex-1 px-8 py-4 font-black text-[10px] uppercase text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-[20px] transition-all tracking-widest">Cancelar</button>
                        <button onClick={handleSubmit} disabled={loading} className="flex-[2] md:flex-none px-12 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] uppercase tracking-widest rounded-[20px] shadow-2xl shadow-emerald-500/20 active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50">
                            {loading ? 'Procesando...' : <><Save size={18}/> Confirmar Venta</>}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VentaForm;