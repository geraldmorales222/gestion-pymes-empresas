import React, { useEffect, useState, useCallback } from 'react';
import api from '../../api/api';
import { 
    ChevronLeft, ChevronRight, Plus, ArrowLeft, 
    CheckCircle, XCircle, Eye, Calendar, DollarSign
} from 'lucide-react';
import CompraForm from './CompraForm';

export interface PaginatedResponse<T> { count: number; results: T[]; }

interface GastoAnual { mes: number; total: number | string; }
interface GastoMensual { dia: number; total: number | string; }

interface DetalleCompra {
    id: number;
    proveedor_nombre: string;
    fecha_compra: string;
    monto_total: number;
    estado: string;
    lineas: { producto_nombre: string; cantidad: number; precio_unitario: number; subtotal: number; }[];
}

const ComprasDashboard: React.FC = () => {
    const [vista, setVista] = useState<'anual' | 'mensual' | 'diaria'>('anual');
    const [mostrarForm, setMostrarForm] = useState(false);
    const [ordenDetalleId, setOrdenDetalleId] = useState<number | null>(null);
    
    // ✅ CORRECCIÓN: Ahora inicia en 'completada' para ver los gastos reales de inmediato
    const [filtroEstado, setFiltroEstado] = useState<'pendiente' | 'borrador' | 'completada' | 'anulada'>('completada');
    
    const [anioActual, setAnioActual] = useState(new Date().getFullYear());
    const [mesSeleccionado, setMesSeleccionado] = useState<number>(new Date().getMonth() + 1);
    const [diaSeleccionado, setDiaSeleccionado] = useState<number | null>(null);
    
    const [comprasAnualesRecientes, setComprasAnualesRecientes] = useState<DetalleCompra[]>([]);
    const [resumenAnual, setResumenAnual] = useState<GastoAnual[]>([]);
    const [datosMensuales, setDatosMensuales] = useState<GastoMensual[]>([]);
    const [listadoVistaActual, setListadoVistaActual] = useState<DetalleCompra[]>([]);
    const [loading, setLoading] = useState(true);

    const mesesNombres = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    const diasSemana = ["LUN", "MAR", "MIE", "JUE", "VIE", "SAB", "DOM"];

    const cargarAnual = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<GastoAnual[]>(`/compras/resumen_anual/`, { params: { anio: anioActual } });
            setResumenAnual(res.data);
            const resLista = await api.get<PaginatedResponse<DetalleCompra>>('/compras/', { params: { anio: anioActual, estado: filtroEstado, limit: 10 } });
            setComprasAnualesRecientes(resLista.data.results || []);
        } catch (e) { setResumenAnual([]); setComprasAnualesRecientes([]); } finally { setLoading(false); }
    }, [anioActual, filtroEstado]);

    const cargarMensual = useCallback(async () => {
        setLoading(true);
        try {
            const resTotales = await api.get<GastoMensual[]>(`/compras/resumen_mensual/`, { params: { anio: anioActual, mes: mesSeleccionado } });
            setDatosMensuales(resTotales.data);
            const resDetalle = await api.get<PaginatedResponse<DetalleCompra>>(`/compras/`, { 
                params: { mes: mesSeleccionado, anio: anioActual, estado: filtroEstado } 
            });
            setListadoVistaActual(resDetalle.data.results || []);
        } catch (e) { setListadoVistaActual([]); } finally { setLoading(false); }
    }, [anioActual, mesSeleccionado, filtroEstado]);

    const cargarDiario = useCallback(async () => {
        if (!diaSeleccionado) return;
        setLoading(true);
        try {
            const fechaStr = `${anioActual}-${String(mesSeleccionado).padStart(2, '0')}-${String(diaSeleccionado).padStart(2, '0')}`;
            const res = await api.get<PaginatedResponse<DetalleCompra>>(`/compras/`, { 
                params: { fecha_compra: fechaStr, estado: filtroEstado } 
            });
            setListadoVistaActual(res.data.results || []);
        } catch (e) { setListadoVistaActual([]); } finally { setLoading(false); }
    }, [anioActual, mesSeleccionado, diaSeleccionado, filtroEstado]);

    useEffect(() => {
        if (vista === 'anual') cargarAnual();
        else if (vista === 'mensual') cargarMensual();
        else if (vista === 'diaria') cargarDiario();
    }, [vista, filtroEstado, cargarAnual, cargarMensual, cargarDiario]);

    const renderSelectorEstados = (titulo: string) => (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 border-b-4 border-blue-500/30 dark:border-blue-500/10 pb-6 text-left italic">
            <h2 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tighter">{titulo}</h2>
            <div className="flex flex-wrap gap-2 bg-slate-200/50 dark:bg-slate-800 p-1.5 rounded-[20px] border border-slate-200 dark:border-slate-700 w-full md:w-auto">
                {(['pendiente', 'borrador', 'completada', 'anulada'] as const).map((est) => (
                    <button key={est} onClick={() => { setListadoVistaActual([]); setFiltroEstado(est); }} 
                        className={`flex-1 md:flex-none px-4 md:px-6 py-2.5 rounded-[15px] font-black text-[9px] md:text-[10px] uppercase tracking-widest transition-all ${
                            filtroEstado === est ? 'bg-blue-600 text-white shadow-lg scale-105' : 'text-slate-400 hover:text-blue-600'
                        }`}>{est}s</button>
                ))}
            </div>
        </div>
    );

    const renderTablaCompras = (data: DetalleCompra[]) => (
        <div className="bg-white dark:bg-slate-900 rounded-[30px] md:rounded-[40px] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden text-left relative italic">
            <div className="overflow-x-auto scrollbar-hide">
                <table className="w-full text-left border-collapse min-w-[900px] md:min-w-full">
                    <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-[10px] font-black uppercase tracking-[0.15em] border-b border-slate-100 dark:border-slate-800">
                            <th className="sticky left-0 bg-slate-50 dark:bg-slate-800 z-30 px-6 py-5 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">ID / Orden</th>
                            <th className="px-6 py-5">Fecha</th>
                            <th className="px-6 py-5">Proveedor</th>
                            <th className="px-6 py-5 text-right">Monto Total</th>
                            <th className="sticky right-0 bg-slate-50 dark:bg-slate-800 z-30 px-6 py-5 text-center shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.1)]">Acción</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                        {data.length === 0 ? (
                            <tr><td colSpan={5} className="p-20 text-center font-black text-slate-300 uppercase italic tracking-widest">Sin registros encontrados</td></tr>
                        ) : data.map((compra) => (
                            <React.Fragment key={compra.id}>
                                <tr className="hover:bg-blue-50/20 dark:hover:bg-slate-800/40 transition-colors group">
                                    <td className="sticky left-0 bg-white dark:bg-slate-900 z-20 px-6 py-5 border-r border-slate-100 dark:border-slate-800">
                                        <div className="font-black text-blue-600 dark:text-blue-400 text-xs uppercase">OC-{compra.id}</div>
                                    </td>
                                    <td className="px-6 py-5 text-xs font-bold text-slate-500 dark:text-slate-400">
                                        {new Date(compra.fecha_compra).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })}
                                    </td>
                                    <td className="px-6 py-5 font-black text-slate-700 dark:text-slate-200 uppercase text-xs truncate max-w-[200px]">{compra.proveedor_nombre}</td>
                                    <td className="px-6 py-5 text-right font-black text-blue-600 dark:text-blue-400 text-sm">${Number(compra.monto_total).toLocaleString('es-CL')}</td>
                                    <td className="sticky right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md z-20 px-4 py-4 text-center border-l border-slate-100 dark:border-slate-800 shadow-[-2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                                        <button onClick={() => setOrdenDetalleId(ordenDetalleId === compra.id ? null : compra.id)} className={`px-4 py-2 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all ${ordenDetalleId === compra.id ? 'bg-slate-800 text-white shadow-lg' : 'bg-blue-50 text-blue-600 dark:bg-blue-900/30'}`}>Ver</button>
                                    </td>
                                </tr>
                                {ordenDetalleId === compra.id && (
                                    <tr className="bg-slate-50 dark:bg-slate-800/30">
                                        <td colSpan={5} className="p-4 md:p-8">
                                            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-inner">
                                                <table className="w-full text-[11px]">
                                                    <thead className="bg-blue-600 text-white font-black uppercase text-[9px]">
                                                        <tr><th className="p-4">Insumo</th><th className="p-4 text-center">Cant.</th><th className="p-4 text-right">Unitario</th><th className="p-4 text-right">Subtotal</th></tr>
                                                    </thead>
                                                    <tbody className="divide-y text-slate-600 dark:text-slate-300 font-bold italic">
                                                        {compra.lineas.map((l, i) => (
                                                            <tr key={i}><td className="p-4">{l.producto_nombre}</td><td className="p-4 text-center">{l.cantidad}</td><td className="p-4 text-right">${Number(l.precio_unitario).toLocaleString()}</td><td className="p-4 text-right font-black text-blue-600 italic">${Number(l.subtotal).toLocaleString()}</td></tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </React.Fragment>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );

    const renderAnual = () => (
        <div className="space-y-12 animate-in fade-in duration-500 italic">
            <div className="grid grid-cols-2 md:grid-cols-4 bg-white dark:bg-slate-900 rounded-[40px] overflow-hidden border-4 border-blue-600 shadow-2xl">
                {mesesNombres.map((nombre, index) => {
                    const total = resumenAnual.find(d => d.mes === index + 1)?.total || 0;
                    return (
                        <div key={nombre} onClick={() => { setListadoVistaActual([]); setMesSeleccionado(index + 1); setVista('mensual'); }}
                             className="h-32 md:h-40 border-r border-b border-blue-100 dark:border-blue-900/30 hover:bg-blue-50 transition-all p-5 cursor-pointer flex flex-col justify-between group">
                            <span className="text-[11px] font-black text-blue-800 dark:text-blue-500 uppercase tracking-widest text-center border-b border-blue-100 pb-2">{nombre}</span>
                            <p className="text-xl md:text-3xl font-black text-blue-600 dark:text-blue-400 text-right tracking-tighter italic">${Number(total).toLocaleString('es-CL')}</p>
                        </div>
                    );
                })}
            </div>
            <div className="mt-16">{renderSelectorEstados("Últimas Compras")}{renderTablaCompras(comprasAnualesRecientes)}</div>
        </div>
    );

    const renderMensual = () => {
        const diasEnMes = new Date(anioActual, mesSeleccionado, 0).getDate();
        const inicioLunes = (new Date(anioActual, mesSeleccionado - 1, 1).getDay() + 6) % 7;
        const celdas = [];
        for (let i = 0; i < inicioLunes; i++) celdas.push(<div key={`e-${i}`} className="h-28 md:h-36 bg-slate-50 dark:bg-slate-900/30 border-r border-b border-slate-100 dark:border-slate-800" />);
        for (let dia = 1; dia <= diasEnMes; dia++) {
            const total = datosMensuales.find(d => d.dia === dia)?.total || 0;
            celdas.push(
                <div key={dia} onClick={() => { setListadoVistaActual([]); setDiaSeleccionado(dia); setVista('diaria'); }} 
                    className="h-28 md:h-40 border-r border-b border-slate-100 dark:border-slate-800 p-3 md:p-5 flex flex-col justify-between hover:bg-blue-500/10 cursor-pointer bg-white dark:bg-slate-900 transition-all group text-left italic">
                    <span className="font-black text-slate-300 dark:text-slate-700 text-xl md:text-2xl group-hover:text-blue-500 transition-colors">{dia}</span>
                    {Number(total) > 0 && <div className="text-right"><p className="text-sm md:text-xl font-black text-blue-600 dark:text-blue-400 leading-none tracking-tighter italic">${Number(total).toLocaleString('es-CL')}</p><div className="h-1.5 w-10 bg-blue-500 ml-auto mt-2 rounded-full opacity-60 group-hover:w-full transition-all duration-500"></div></div>}
                </div>
            );
        }
        return (
            <div className="space-y-8 animate-in slide-in-from-right duration-500 text-left italic">
                <button onClick={() => { setListadoVistaActual([]); setVista('anual'); }} className="text-blue-600 font-black text-[10px] uppercase tracking-widest flex items-center gap-2 group"><ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform"/> Volver al Anual</button>
                <div className="bg-white dark:bg-slate-900 border-4 border-blue-600 rounded-[40px] shadow-2xl overflow-hidden flex flex-col">
                    <div className="bg-blue-600 p-6 text-center shadow-lg"><span className="text-white font-black text-3xl md:text-4xl uppercase tracking-[0.3em] italic">{mesesNombres[mesSeleccionado - 1]}</span></div>
                    <div className="grid grid-cols-7 text-center py-4 bg-blue-50/50 dark:bg-slate-950/50 border-b border-blue-100 dark:border-blue-800 font-black uppercase text-xs text-blue-800 tracking-widest">{diasSemana.map(d => <div key={d}>{d}</div>)}</div>
                    <div className="grid grid-cols-7 bg-slate-100 dark:bg-slate-800">{celdas}</div>
                </div>
                <div className="mt-16">{renderSelectorEstados(`Gastos de ${mesesNombres[mesSeleccionado-1]}`)}{renderTablaCompras(listadoVistaActual)}</div>
            </div>
        );
    };

    const renderDiaria = () => {
        const totalDia = listadoVistaActual.reduce((acc, curr) => acc + Number(curr.monto_total), 0);
        return (
            <div className="space-y-10 animate-in fade-in duration-500 text-left italic">
                <button onClick={() => { setListadoVistaActual([]); setVista('mensual'); }} className="text-blue-600 font-black text-[10px] uppercase tracking-widest flex items-center gap-2 group italic"><ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform"/> Volver al Mes</button>
                <div className="bg-blue-900 dark:bg-blue-950 p-8 md:p-12 rounded-[40px] text-white shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b-8 border-blue-500">
                    <div><h2 className="text-5xl md:text-7xl font-black uppercase tracking-tighter italic leading-none">{diaSeleccionado} {mesesNombres[mesSeleccionado-1]}</h2><p className="text-blue-400 font-bold text-[10px] tracking-[0.5em] mt-4 uppercase">{anioActual}</p></div>
                    <div className="bg-white/10 p-6 md:p-8 rounded-[35px] border border-white/20 text-right backdrop-blur-md shadow-xl"><p className="text-[10px] font-black uppercase opacity-60 tracking-widest mb-1">Inversión del Día</p><p className="text-4xl md:text-6xl font-black italic tracking-tighter">${totalDia.toLocaleString('es-CL')}</p></div>
                </div>
                <div className="mt-10">{renderSelectorEstados(`Órdenes del Día ${diaSeleccionado}`)}{renderTablaCompras(listadoVistaActual)}</div>
            </div>
        );
    };

    return (
        <div className="p-4 md:p-10 bg-slate-50 dark:bg-slate-950 min-h-screen transition-all duration-300 overflow-x-hidden italic">
            {mostrarForm && <CompraForm onClose={() => setMostrarForm(false)} onSuccess={() => cargarAnual()} />}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12 border-b-8 border-blue-600 pb-8 text-left">
                <div><h1 className="text-5xl md:text-7xl font-black text-slate-800 dark:text-white uppercase tracking-tighter leading-none italic">Inversión</h1><p className="text-slate-400 font-black uppercase text-[9px] tracking-[0.5em] mt-4">{anioActual}</p></div>
                {vista === 'anual' && (
                    <div className="flex flex-wrap gap-4 w-full md:w-auto">
                        <div className="flex items-center bg-white dark:bg-slate-900 border-4 border-blue-600 rounded-2xl overflow-hidden h-14 md:h-16 shadow-lg">
                            <button onClick={() => { setListadoVistaActual([]); setAnioActual(a => a - 1); }} className="px-4 hover:bg-blue-50 text-blue-900 dark:text-blue-400 transition-colors"><ChevronLeft size={24}/></button>
                            <span className="px-6 md:px-10 font-black text-xl text-blue-900 dark:text-white border-x-4 border-blue-100 dark:border-blue-800">{anioActual}</span>
                            <button onClick={() => { setListadoVistaActual([]); setAnioActual(a => a + 1); }} className="px-4 hover:bg-blue-50 text-blue-900 dark:text-blue-400 transition-colors"><ChevronRight size={24}/></button>
                        </div>
                        <button onClick={() => setMostrarForm(true)} className="flex-1 md:flex-none bg-blue-600 hover:bg-blue-700 text-white px-10 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-2xl active:scale-95 transition-all"><Plus size={20} className="inline mr-2"/> Nueva Orden</button>
                    </div>
                )}
            </div>
            {loading && vista !== 'diaria' && vista !== 'mensual' ? (
                <div className="flex flex-col items-center justify-center py-48"><div className="w-16 h-16 border-8 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div></div>
            ) : (
                vista === 'anual' ? renderAnual() : vista === 'mensual' ? renderMensual() : renderDiaria()
            )}
        </div>
    );
};

export default ComprasDashboard;