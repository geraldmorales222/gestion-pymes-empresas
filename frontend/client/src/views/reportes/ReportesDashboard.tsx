import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';
import { 
    ResponsiveContainer, Bar, ComposedChart, PieChart, Pie, Cell, Tooltip 
} from 'recharts';
import { 
    AlertCircle, Download, RefreshCw, ChevronRight, PieChart as PieIcon 
} from 'lucide-react';

const ReportesDashboard: React.FC = () => {
    const navigate = useNavigate();
    const [periodo, setPeriodo] = useState('Anual');
    const [data, setData] = useState<any>(null);
    const [dataTop, setDataTop] = useState<any[]>([]);
    const [dataCritico, setDataCritico] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const meses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

    const fetchReportes = async () => {
        setLoading(true);
        try {
            const params: any = { anio: 2025 };
            if (periodo !== 'Anual') params.mes = meses.indexOf(periodo) + 1;
            const [resDash, resTop, resCritico] = await Promise.all([
                api.get('/reportes/dashboard_anual/', { params }),
                api.get('/reportes/productos_top/'),
                api.get('/reportes/stock_critico/')
            ]);
            setData(resDash.data);
            setDataTop(resTop.data as any[]);
            setDataCritico(resCritico.data as any[]);
        } catch (e) { console.error(e); } finally { setLoading(false); }
    };

    useEffect(() => { fetchReportes(); }, [periodo]);

    const totalVentas = data?.resumen?.total_ventas || 0;
    const totalCompras = data?.resumen?.total_compras || 0;
    const utilidad = totalVentas - totalCompras;

    const pieData = [
        { name: 'Ventas', value: totalVentas, color: '#60a5fa' },
        { name: 'Compras', value: totalCompras, color: '#4ade80' }
    ];

    const formatCurrency = (value: any) => `$${Number(value).toLocaleString('es-CL')}`;

    if (loading && !data) return <div className="h-screen flex items-center justify-center font-black text-slate-400 animate-pulse">CARGANDO...</div>;

    return (
        <div className="p-6 md:p-12 bg-white dark:bg-slate-950 min-h-screen transition-all italic">
            
            {/* ENCABEZADO */}
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
                <div className="text-left">
                    <h1 className="text-4xl font-black text-slate-800 dark:text-white tracking-tighter">Reportes Simples</h1>
                    <p className="text-slate-400 text-sm font-bold">Resumen claro de tu negocio.</p>
                </div>
                <select 
                    value={periodo} 
                    onChange={(e) => setPeriodo(e.target.value)}
                    className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-6 py-2 rounded-xl text-xs font-black text-slate-600 dark:text-white outline-none cursor-pointer"
                >
                    <option value="Anual">📅 Todo el Año 2025</option>
                    {meses.map(m => <option key={m} value={m}>{m} 2025</option>)}
                </select>
            </header>

            {/* GRID 1: VENTAS Y COMPRAS CON GRÁFICOS DE BARRAS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8 text-left">
                {/* VENTAS */}
                <div className="bg-[#f0f9ff] dark:bg-blue-900/10 border border-[#e0f2fe] dark:border-blue-800/30 p-10 rounded-[2.5rem] flex flex-col justify-between min-h-[380px]">
                    <h3 className="text-[#1e3a8a] dark:text-blue-400 font-black uppercase text-sm">Ventas del Período</h3>
                    <div className="h-32 w-full my-6">
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={data?.line_data || []}>
                                <Bar dataKey="ventas" fill="#60a5fa" radius={[6, 6, 0, 0]} isAnimationActive={true} />
                                <Tooltip 
                                    formatter={(value) => [formatCurrency(value), ""]}
                                    contentStyle={{ borderRadius: '15px', border: 'none', fontWeight: 'bold' }}
                                />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="text-center">
                        <p className="text-6xl font-black text-[#1e3a8a] dark:text-blue-300 tracking-tighter italic">{formatCurrency(totalVentas)}</p>
                        <p className="text-[#60a5fa] text-[10px] font-black mt-2 tracking-widest uppercase">Promedio Mensual: {formatCurrency(totalVentas / 12)}</p>
                    </div>
                </div>

                {/* COMPRAS */}
                <div className="bg-[#f0fdf4] dark:bg-emerald-900/10 border border-[#dcfce7] dark:border-emerald-800/30 p-10 rounded-[2.5rem] flex flex-col justify-between min-h-[380px]">
                    <h3 className="text-[#14532d] dark:text-emerald-400 font-black uppercase text-sm">Compras del Período</h3>
                    <div className="h-32 w-full my-6">
                        <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={data?.line_data || []}>
                                <Bar dataKey="compras" fill="#4ade80" radius={[6, 6, 0, 0]} isAnimationActive={true} />
                                <Tooltip 
                                    formatter={(value) => [formatCurrency(value), ""]}
                                    contentStyle={{ borderRadius: '15px', border: 'none', fontWeight: 'bold' }}
                                />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="text-center">
                        <p className="text-6xl font-black text-[#14532d] dark:text-emerald-300 tracking-tighter italic">{formatCurrency(totalCompras)}</p>
                        <p className="text-[#22c55e] text-[10px] font-black mt-2 tracking-widest uppercase italic">Total Egresos Operativos</p>
                    </div>
                </div>
            </div>

            {/* GRID 2: TORTA Y UTILIDAD (ESTILO APPLE) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8 text-left">
                {/* GRÁFICO DE TORTA */}
                <div className="bg-slate-50 dark:bg-slate-900/30 border border-slate-100 dark:border-slate-800 p-10 rounded-[2.5rem] flex flex-col items-center min-h-[400px]">
                    <h3 className="text-slate-400 font-black uppercase text-sm self-start mb-4 tracking-widest">Distribución</h3>
                    <div className="h-64 w-full relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={pieData} cx="50%" cy="50%" innerRadius={75} outerRadius={105} paddingAngle={8} dataKey="value" stroke="none">
                                    {pieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                                </Pie>
                                <Tooltip formatter={(value) => formatCurrency(value)} />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <PieIcon size={40} className="text-slate-200 dark:text-slate-700" />
                        </div>
                    </div>
                    <div className="flex gap-6 mt-4">
                        <div className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-500"><div className="w-3 h-3 bg-blue-400 rounded-full" /> Ventas</div>
                        <div className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-500"><div className="w-3 h-3 bg-emerald-400 rounded-full" /> Compras</div>
                    </div>
                </div>

                {/* UTILIDAD NETA */}
                <div className="bg-[#fffbeb] dark:bg-amber-900/10 border border-[#fef3c7] dark:border-amber-800/30 p-10 rounded-[2.5rem] flex flex-col justify-center min-h-[400px]">
                    <h3 className="text-amber-600 dark:text-amber-400 font-black uppercase text-sm mb-10 tracking-widest">Balance Financiero</h3>
                    <div className="space-y-6">
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Ingresos Totales</p>
                            <p className="text-3xl font-black text-slate-700 dark:text-slate-300 italic">{formatCurrency(totalVentas)}</p>
                        </div>
                        <div className="pb-6 border-b border-amber-200 dark:border-amber-800/50">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Gastos Totales</p>
                            <p className="text-3xl font-black text-slate-700 dark:text-slate-300 italic">{formatCurrency(totalCompras)}</p>
                        </div>
                        <div>
                            <p className="text-[11px] font-black text-amber-600 uppercase tracking-[0.3em]">Utilidad Neta Real</p>
                            <p className={`text-7xl font-black tracking-tighter italic ${utilidad >= 0 ? 'text-amber-500' : 'text-red-500'}`}>
                                {formatCurrency(utilidad)}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* GRID 3: PRODUCTOS Y STOCK (BASADO EN TUS FOTOS) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12 text-left">
                {/* MÁS VENDIDOS */}
                <div className="bg-[#fffbeb] dark:bg-amber-900/10 border border-[#fef3c7] dark:border-amber-800/30 p-10 rounded-[2.5rem]">
                    <h3 className="font-black text-slate-800 dark:text-amber-100 text-sm uppercase mb-8 tracking-tighter italic underline decoration-amber-300 decoration-4 underline-offset-8">Productos Más Vendidos</h3>
                    <div className="space-y-6">
                        {dataTop.slice(0, 5).map((prod: any, i: number) => (
                            <div key={i}>
                                <div className="flex justify-between text-xs font-black uppercase mb-2">
                                    <span className="text-slate-600 dark:text-slate-300">{i + 1}. {prod.lineas__producto__nombre}</span>
                                    <span className="text-amber-500 italic">{prod.total_vendido} uds.</span>
                                </div>
                                <div className="h-3 bg-slate-200/50 dark:bg-slate-800 rounded-full overflow-hidden">
                                    <div className="h-full bg-gradient-to-r from-amber-300 to-amber-500 rounded-full" style={{ width: `${(prod.total_vendido / (dataTop[0]?.total_vendido || 1)) * 100}%` }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* STOCK CRÍTICO */}
                <div className="bg-[#fef2f2] dark:bg-red-900/10 border border-[#fee2e2] dark:border-red-800/30 p-10 rounded-[2.5rem] flex flex-col">
                    <h3 className="font-black text-slate-800 dark:text-red-100 text-sm uppercase mb-8 tracking-tighter italic underline decoration-red-300 decoration-4 underline-offset-8">Stock Crítico</h3>
                    <div className="flex-grow space-y-3">
                        {dataCritico.length > 0 ? dataCritico.slice(0, 4).map((prod: any, i: number) => (
                            <div key={i} className="bg-white dark:bg-slate-900 p-5 rounded-2xl flex items-center gap-4 shadow-sm border border-red-50 dark:border-red-900/20 group hover:border-red-500 transition-all">
                                <AlertCircle className="text-amber-500 group-hover:scale-110 transition-transform" size={20} />
                                <div>
                                    <p className="text-xs font-black uppercase text-slate-800 dark:text-slate-200">{prod.nombre}</p>
                                    <p className="text-[10px] font-black text-red-500 uppercase italic">{prod.stock_actual} unidades restantes</p>
                                </div>
                            </div>
                        )) : <p className="text-center py-10 font-black text-emerald-500 uppercase text-xs">✅ Todo bajo control</p>}
                    </div>
                    <button onClick={() => navigate('/dashboard/productos')} className="mt-8 w-full bg-white dark:bg-slate-900 py-4 rounded-2xl font-black text-[10px] uppercase text-slate-500 dark:text-slate-300 border border-slate-100 dark:border-slate-800 flex items-center justify-center gap-2 hover:bg-slate-900 hover:text-white transition-all shadow-sm active:scale-95">
                        Ir a Inventario <ChevronRight size={14} />
                    </button>
                </div>
            </div>

            {/* ACCIONES FOOTER */}
            <div className="flex flex-col md:flex-row justify-center gap-4 pb-10">
                <button className="px-10 py-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl font-black text-[11px] uppercase text-slate-600 dark:text-white flex items-center justify-center gap-3 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 shadow-xl transition-all active:scale-95">
                    <Download size={18} className="text-blue-500" /> Exportar a Excel
                </button>
                <button onClick={fetchReportes} className="px-10 py-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl font-black text-[11px] uppercase text-slate-600 dark:text-white flex items-center justify-center gap-3 hover:bg-slate-800 hover:text-white transition-all shadow-xl active:scale-95">
                    <RefreshCw size={18} className={`text-blue-500 ${loading ? 'animate-spin' : ''}`} /> Actualizar Reportes
                </button>
            </div>
        </div>
    );
};

export default ReportesDashboard;