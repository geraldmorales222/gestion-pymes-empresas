import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { 
    ShoppingCart, DollarSign, Wallet, CheckSquare, Zap, 
    AlertTriangle, RefreshCw, Plus, Users, Package, 
    ChevronRight, Trash2, X, FileText, Clock, Calendar, 
    ChevronDown, Truck, BarChart3, Home 
} from 'lucide-react';

const formatYAxis = (value: any) => {
    if (typeof value !== 'number' || isNaN(value)) return "0";
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(0)}k`;
    return value.toString();
};

const HomeDashboard: React.FC = () => {
    const navigate = useNavigate();
    const [periodo, setPeriodo] = useState('Anual');
    const [data, setData] = useState<any>(null);
    const [criticos, setCriticos] = useState<any[]>([]);
    const [comprasPendientes, setComprasPendientes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [tareas, setTareas] = useState<any[]>([]);
    const [nuevaTarea, setNuevaTarea] = useState('');
    const [showTareasModal, setShowTareasModal] = useState(false);
    const [selectedCompra, setSelectedCompra] = useState<any>(null);

    const meses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

    const extraerLista = (res: any) => {
        const base = res?.data || res;
        if (Array.isArray(base)) return base;
        if (base?.results && Array.isArray(base.results)) return base.results;
        return [];
    };

    const fetchData = async () => {
        setLoading(true);
        try {
            const params: any = { anio: 2025 };
            if (periodo !== 'Anual') params.mes = meses.indexOf(periodo) + 1;
            const [resHome, resCritico, resTareas, resPendientes] = await Promise.all([
                api.get('/reportes/home_summary/', { params }),
                api.get('/reportes/stock_critico/'),
                api.get('/tareas/', { params: { limit: 50 } }),
                api.get('/compras/', { params: { estado: 'pendientes' } }) 
            ]);
            setData(resHome.data);
            setCriticos(extraerLista(resCritico));
            setTareas(extraerLista(resTareas));
            setComprasPendientes(extraerLista(resPendientes));
        } catch (e) { console.error(e); } finally { setLoading(false); }
    };

    useEffect(() => { fetchData(); }, [periodo]);

    const agregarTarea = async () => {
        if (!nuevaTarea.trim()) return;
        try { await api.post('/tareas/', { descripcion: nuevaTarea }); setNuevaTarea(''); fetchData(); } catch (e) { console.error(e); }
    };

    const toggleTarea = async (id: number, estado: boolean) => {
        try { await api.patch(`/tareas/${id}/`, { completada: !estado }); fetchData(); } catch (e) { console.error(e); }
    };

    const eliminarTarea = async (id: number) => {
        const confirmar = window.confirm("¿Eliminar esta tarea?");
        if (!confirmar) return;
        try { await api.delete(`/tareas/${id}/`); fetchData(); } catch (e) { console.error(e); }
    };

    const confirmarIngreso = async (id: number) => {
        const confirmar = window.confirm("¿Confirmar ingreso de mercadería? Esto actualizará el stock.");
        if (!confirmar) return;
        try { await api.post(`/compras/${id}/marcar_recibida/`); setSelectedCompra(null); fetchData(); } catch (e) { alert("Error"); }
    };

    const eliminarCompra = async (id: number) => {
        const confirmar = window.confirm("¿ESTÁS SEGURO? Esta acción eliminará permanentemente la orden de compra.");
        if (!confirmar) return;
        try { await api.delete(`/compras/${id}/`); setSelectedCompra(null); fetchData(); } catch (e) { alert("Error"); }
    };

    if (loading && !data) return (
        <div className="h-screen flex items-center justify-center font-black text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-900 uppercase">Sincronizando...</div>
    );

    return (
        <div className="p-4 md:p-10 bg-slate-50 dark:bg-slate-900 min-h-screen transition-colors duration-300">
            {/* Header */}
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
                <div>
                    <h1 className="text-3xl font-black text-slate-800 dark:text-white tracking-tighter uppercase">Dashboard</h1>
                    <p className="text-slate-500 font-semibold">{periodo === 'Anual' ? 'Resumen Consolidado 2025' : `${periodo} 2025`}</p>
                </div>
                <div className="flex items-center gap-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-4 py-2 rounded-2xl shadow-sm text-slate-700 dark:text-white">
                    <Calendar size={16} className="text-blue-500" />
                    <select className="bg-transparent border-none outline-none font-bold text-sm cursor-pointer" value={periodo} onChange={(e) => setPeriodo(e.target.value)}>
                        <option value="Anual" className="bg-white text-slate-900">Año 2025</option>
                        {meses.map(m => <option key={m} value={m} className="bg-white text-slate-900">{m}</option>)}
                    </select>
                </div>
            </header>

            {/* KPI GRID */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                <div className="p-8 bg-white dark:bg-slate-800 rounded-[32px] border-l-[6px] border-blue-500 shadow-sm transition-all"><div className="flex items-center gap-3 text-slate-400 font-bold text-xs uppercase"><ShoppingCart size={18} /> Ventas</div><div className="text-4xl font-black mt-4 text-slate-800 dark:text-white">${data?.kpis?.ventas_monto?.toLocaleString('es-CL')}</div></div>
                <div className="p-8 bg-white dark:bg-slate-800 rounded-[32px] border-l-[6px] border-emerald-500 shadow-sm transition-all"><div className="flex items-center gap-3 text-slate-400 font-bold text-xs uppercase"><Package size={18} /> Gastos</div><div className="text-4xl font-black mt-4 text-slate-800 dark:text-white">${data?.kpis?.gastos_monto?.toLocaleString('es-CL')}</div></div>
                <div className={`p-8 bg-white dark:bg-slate-800 rounded-[32px] border-l-[6px] shadow-sm transition-all ${data?.kpis?.saldo < 0 ? 'border-red-500' : 'border-amber-500'}`}><div className="flex items-center gap-3 text-slate-400 font-bold text-xs uppercase"><Wallet size={18} /> Saldo</div><div className={`text-4xl font-black mt-4 ${data?.kpis?.saldo < 0 ? 'text-red-500' : 'text-slate-800 dark:text-white'}`}>${data?.kpis?.saldo?.toLocaleString('es-CL')}</div></div>
            </div>

            {/* MAIN GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-8 rounded-[32px] border border-slate-200 dark:border-slate-700 shadow-sm">
                    <h3 className="text-lg font-black text-slate-800 dark:text-white mb-8 uppercase italic">Evolución Financiera</h3>
                    <div className="h-[320px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data?.chart_data || []}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" opacity={0.2} />
                                <XAxis dataKey={periodo === 'Anual' ? 'name' : 'day'} axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                                <YAxis axisLine={false} tickLine={false} tickFormatter={formatYAxis} tick={{fill: '#94a3b8', fontSize: 11}} width={50} />
                                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', backgroundColor: '#1e293b', color: '#fff' }} />
                                <Area type="monotone" dataKey="ingresos" stroke="#3b82f6" fillOpacity={0.1} fill="#3b82f6" strokeWidth={4} />
                                <Area type="monotone" dataKey="gastos" stroke="#10b981" fillOpacity={0.1} fill="#10b981" strokeWidth={4} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="flex flex-col gap-6">
                    {/* Compras Panel - ESTÉTICA ORIGINAL RECUPERADA */}
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-[32px] border border-slate-200 dark:border-slate-700 shadow-sm">
                        <div className="flex justify-between items-center mb-6">
                            <span className="flex items-center gap-2 font-black text-slate-800 dark:text-white text-sm uppercase"><ShoppingCart size={16} className="text-blue-500" /> Compras</span>
                            <button onClick={() => navigate('/dashboard/compras')} className="bg-blue-600 dark:bg-blue-900/40 text-white dark:text-blue-400 font-bold text-[10px] px-3 py-1.5 rounded-lg uppercase shadow-md shadow-blue-500/20">Gestionar</button>
                        </div>
                        <div className="space-y-3">
                            {comprasPendientes.slice(0, 3).map((compra) => (
                                <div key={compra.id} onClick={() => setSelectedCompra(compra)} className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-transparent hover:border-blue-500 cursor-pointer transition-all">
                                    <div className="p-2 bg-white dark:bg-slate-800 rounded-lg shadow-sm">
                                        {compra.estado === 'borrador' ? <FileText size={16} className="text-slate-400"/> : <Clock size={16} className="text-amber-500"/>}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-sm font-black text-slate-800 dark:text-white truncate">{compra.referencia || `OC-${compra.id}`}</div>
                                        <div className="text-[11px] text-blue-500 font-black italic">${compra.monto_total?.toLocaleString('es-CL')}</div>
                                    </div>
                                    <span className={`text-[9px] font-black px-2 py-1 rounded-md uppercase ${compra.estado === 'borrador' ? 'bg-slate-200 text-slate-600' : 'bg-amber-100 text-amber-600'}`}>{compra.estado}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Tareas Panel */}
                    <div className="bg-white dark:bg-slate-800 p-6 rounded-[32px] border border-slate-200 dark:border-slate-700 shadow-sm">
                        <div className="flex justify-between items-center mb-4">
                            <span className="flex items-center gap-2 font-black text-slate-800 dark:text-white text-sm uppercase"><CheckSquare size={16} className="text-blue-500" /> Tareas</span>
                            <button onClick={() => setShowTareasModal(true)} className="bg-blue-600 dark:bg-blue-900/40 text-white dark:text-blue-400 font-bold text-[10px] px-3 py-1.5 rounded-lg uppercase shadow-md shadow-blue-500/20">Ver Todas</button>
                        </div>
                        <div className="flex gap-2 mb-4">
                            <input className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 text-sm text-slate-800 dark:text-white outline-none focus:border-blue-500" value={nuevaTarea} onChange={(e) => setNuevaTarea(e.target.value)} placeholder="Nueva..." onKeyPress={(e) => e.key === 'Enter' && agregarTarea()} />
                            <button onClick={agregarTarea} className="bg-blue-600 text-white p-2 rounded-xl shadow-lg shadow-blue-500/20"><Plus size={20}/></button>
                        </div>
                        <div className="space-y-2">
                            {tareas.slice(0, 3).map((t) => (
                                <div key={t.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-900 rounded-xl">
                                    <div className="flex items-center gap-3">
                                        <input type="checkbox" checked={t.completada} onChange={() => toggleTarea(t.id, t.completada)} />
                                        <span className={`text-sm font-semibold ${t.completada ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}`}>{t.descripcion}</span>
                                    </div>
                                    <Trash2 size={14} className="text-red-400 cursor-pointer" onClick={() => eliminarTarea(t.id)} />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* SECCIÓN INFERIOR */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-10">
                <div className="bg-orange-50 dark:bg-orange-900/10 p-8 rounded-[32px] border border-orange-200 dark:border-orange-800/50 shadow-sm">
                    <h3 className="text-orange-600 dark:text-orange-400 font-black text-sm uppercase mb-6 flex items-center gap-2"><AlertTriangle size={18} /> Alertas de Stock</h3>
                    {criticos.slice(0, 3).map((c, i) => (
                        <div key={i} className="flex justify-between items-center p-4 bg-white dark:bg-slate-800 rounded-2xl mb-3 shadow-sm border border-orange-100 dark:border-orange-900/20">
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 italic uppercase">⚠️ {c.nombre} crítico</span>
                            <button className="bg-orange-600 text-white font-black text-[10px] px-4 py-2 rounded-xl shadow-lg shadow-orange-500/20 uppercase hover:bg-orange-700 transition-all" onClick={() => navigate('/dashboard/productos')}>VER</button>
                        </div>
                    ))}
                </div>

                <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-8 rounded-[32px] border border-slate-200 dark:border-slate-700 shadow-sm">
                    <h3 className="text-slate-800 dark:text-white font-black text-sm uppercase mb-6 flex items-center gap-2 italic"><Zap size={18} className="text-yellow-500" /> Accesos Rápidos</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {[
                            { label: 'Venta', icon: DollarSign, path: '/dashboard/ventas' },
                            { label: 'Gasto', icon: Plus, path: '/dashboard/compras' },
                            { label: 'Clientes', icon: Users, path: '/dashboard/clientes' },
                            { label: 'Stock', icon: Package, path: '/dashboard/productos' },
                            { label: 'Ajustes', icon: RefreshCw, path: '/dashboard/stock' },
                            { label: 'Prov.', icon: Truck, path: '/dashboard/proveedores' },
                            { label: 'Reportes', icon: BarChart3, path: '/dashboard/reportes' },
                            { label: 'Inicio', icon: Home, path: '/dashboard/home' }
                        ].map((btn, idx) => (
                            <button key={idx} onClick={() => navigate(btn.path)} className="flex flex-col items-center gap-3 p-5 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-transparent hover:border-blue-500 hover:bg-white dark:hover:bg-slate-800 transition-all group shadow-sm">
                                <btn.icon size={22} className="text-slate-400 group-hover:text-blue-500 transition-colors" />
                                <span className="font-bold text-[10px] text-slate-600 dark:text-slate-400 uppercase italic tracking-tighter group-hover:text-slate-800 dark:group-hover:text-white">{btn.label}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* BOTÓN ACTUALIZAR */}
            <div className="flex justify-center mt-12 mb-8">
                <button 
                    onClick={fetchData} 
                    className="flex items-center gap-3 px-10 py-4 
                            bg-slate-900 dark:bg-blue-600 
                            text-white 
                            rounded-[24px] font-black text-sm 
                            hover:scale-105 shadow-xl transition-all 
                            uppercase tracking-widest border border-slate-700 dark:border-blue-500"
                >
                    <RefreshCw 
                        size={20} 
                        className={`text-blue-400 ${loading ? 'animate-spin' : ''}`} 
                    /> 
                    Actualizar Dashboard
                </button>
            </div>

            {/* MODAL DETALLE DE COMPRA */}
            {selectedCompra && (
                <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-md flex items-center justify-center z-[9999] p-2 md:p-4" onClick={() => setSelectedCompra(null)}>
                    <div 
                        className="bg-white dark:bg-slate-800 w-full max-w-3xl max-h-[95vh] flex flex-col rounded-[32px] md:rounded-[40px] shadow-2xl relative border border-slate-200 dark:border-slate-700 overflow-hidden" 
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Cabecera fija para que la X no se mueva */}
                        <div className="p-6 md:p-8 pb-0 flex justify-between items-start">
                            <div>
                                <h2 className="text-xl md:text-3xl font-black text-slate-800 dark:text-white uppercase tracking-tighter">Detalle Orden</h2>
                                <span className="text-blue-500 font-black text-base">Nº {selectedCompra.id}</span>
                            </div>
                            <button 
                                className="p-2 bg-slate-100 dark:bg-slate-900 rounded-full text-slate-500 hover:text-red-500 transition-colors" 
                                onClick={() => setSelectedCompra(null)}
                            >
                                <X size={24} />
                            </button>
                        </div>

                        {/* Contenido con SCROLL independiente */}
                        <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-900 p-5 rounded-2xl md:rounded-3xl border border-slate-100 dark:border-slate-700 mb-6">
                                <div className="text-xs md:text-sm font-bold text-slate-700 dark:text-slate-300">Ref: {selectedCompra.referencia || `OC-${selectedCompra.id}`}</div>
                                <div className="text-xs md:text-sm font-bold text-slate-700 dark:text-slate-300">Fecha: {new Date(selectedCompra.fecha_compra).toLocaleDateString()}</div>
                                <div className="text-xs md:text-sm font-bold text-slate-700 dark:text-slate-300 sm:col-span-2">Proveedor: {selectedCompra.proveedor_nombre}</div>
                                <div className="text-xl font-black text-blue-500 sm:col-span-2 pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 italic">Total: ${selectedCompra.monto_total?.toLocaleString('es-CL')}</div>
                            </div>

                            <div className="overflow-x-auto border border-slate-100 dark:border-slate-700 rounded-2xl shadow-sm">
                                <table className="w-full text-left text-sm min-w-[400px]">
                                    <thead className="bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700 font-black text-[10px] uppercase">
                                        <tr><th className="p-4">Producto</th><th className="p-4 text-center">Cant.</th><th className="p-4 text-right">Subtotal</th></tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-slate-800 dark:text-slate-200">
                                        {selectedCompra.lineas?.map((l: any, i: number) => (
                                            <tr key={i}>
                                                <td className="p-4 font-black italic uppercase text-[11px] leading-tight">{l.producto_nombre}</td>
                                                <td className="p-4 text-center font-bold">{l.cantidad}</td>
                                                <td className="p-4 text-right font-black text-blue-500">${(l.cantidad * l.precio_unitario).toLocaleString('es-CL')}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Footer fijo para que los BOTONES siempre estén visibles */}
                        <div className="p-6 md:p-8 bg-slate-50/50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-700 flex flex-col sm:flex-row justify-between items-center gap-4">
                            <span className="bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border border-blue-100 dark:border-blue-900/50 w-full sm:w-auto text-center">
                                {selectedCompra.estado}
                            </span>
                            <div className="flex gap-3 w-full sm:w-auto">
                                <button 
                                    className="flex-1 sm:flex-none px-6 py-3 bg-red-50 dark:bg-red-900/20 text-red-500 font-black rounded-xl hover:bg-red-100 text-xs uppercase transition-all" 
                                    onClick={() => eliminarCompra(selectedCompra.id)}
                                >
                                    Eliminar
                                </button>
                                <button 
                                    className="flex-1 sm:flex-none px-6 py-3 bg-emerald-500 text-white font-black rounded-xl hover:bg-emerald-600 shadow-lg shadow-emerald-500/30 text-xs uppercase transition-all" 
                                    onClick={() => confirmarIngreso(selectedCompra.id)}
                                >
                                    Confirmar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL TAREAS - BLOQUE RESTAURADO */}
            {showTareasModal && (
                <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-[9999] p-2 md:p-4" onClick={() => setShowTareasModal(false)}>
                    <div 
                        className="bg-white dark:bg-slate-800 w-full max-w-lg max-h-[90vh] flex flex-col rounded-[32px] md:rounded-[40px] shadow-2xl relative border border-slate-200 dark:border-slate-700 overflow-hidden" 
                        onClick={e => e.stopPropagation()}
                    >
                        {/* Cabecera Fija */}
                        <div className="p-6 md:p-10 pb-4 flex justify-between items-center border-b border-slate-100 dark:border-slate-700">
                            <h2 className="text-xl md:text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tighter italic">
                                Gestión de <span className="text-blue-500">Tareas</span>
                            </h2>
                            <button 
                                className="p-2 bg-slate-100 dark:bg-slate-900 rounded-full text-slate-500 hover:text-red-500 transition-colors" 
                                onClick={() => setShowTareasModal(false)}
                            >
                                <X size={24} />
                            </button>
                        </div>

                        {/* Cuerpo con Scroll independiente */}
                        <div className="flex-1 overflow-y-auto p-6 md:p-10 pt-4 custom-scrollbar">
                            <div className="space-y-3">
                                {tareas.length > 0 ? (
                                    tareas.map((t) => (
                                        <div 
                                            key={t.id} 
                                            className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-700 transition-all hover:border-blue-500/50"
                                        >
                                            <div className="flex items-center gap-3 flex-1">
                                                <input 
                                                    type="checkbox" 
                                                    className="w-5 h-5 rounded-md border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500" 
                                                    checked={t.completada} 
                                                    onChange={() => toggleTarea(t.id, t.completada)} 
                                                />
                                                <span className={`font-bold italic text-sm md:text-base break-words ${t.completada ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}`}>
                                                    {t.descripcion}
                                                </span>
                                            </div>
                                            <button 
                                                onClick={() => eliminarTarea(t.id)}
                                                className="ml-2 p-2 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-10">
                                        <CheckSquare size={48} className="mx-auto text-slate-200 dark:text-slate-700 mb-4" />
                                        <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">No hay tareas pendientes</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Footer Fijo (Opcional por si quieres poner un botón de cerrar abajo también) */}
                        <div className="p-4 bg-slate-50 dark:bg-slate-900/50 text-center">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                {tareas.filter(t => !t.completada).length} Tareas Pendientes
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default HomeDashboard;