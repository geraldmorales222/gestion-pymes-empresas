import React, { useEffect, useState, useCallback } from 'react';
import api from '../../api/api';
import { 
    ChevronLeft, ChevronRight, Plus, ArrowLeft, Eye 
} from 'lucide-react';
import VentaForm from './VentaForm';

export interface PaginatedResponse<T> { count: number; results: T[]; }

interface IngresoAnual { mes: number; total: number | string; }
interface IngresoMensual { dia: number; total: number | string; }

interface DetalleVenta {
    id: number;
    cliente_nombre: string;
    fecha_venta: string;
    monto_total: number;
    estado: string;
    metodo_pago: string;
    lineas: { producto_nombre: string; cantidad: number; precio_unitario: number; subtotal: number; }[];
}

const VentasDashboard: React.FC = () => {
    const [vista, setVista] = useState<'anual' | 'mensual' | 'diaria'>('anual');
    const [mostrarForm, setMostrarForm] = useState(false);
    const [ventaDetalleId, setVentaDetalleId] = useState<number | null>(null);
    const [filtroEstado, setFiltroEstado] = useState<'borrador' | 'completada' | 'anulada'>('completada');
    
    const [anioActual, setAnioActual] = useState(new Date().getFullYear());
    const [mesSeleccionado, setMesSeleccionado] = useState<number>(new Date().getMonth() + 1);
    const [diaSeleccionado, setDiaSeleccionado] = useState<number | null>(null);
    
    const [ventasAnualesRecientes, setVentasAnualesRecientes] = useState<DetalleVenta[]>([]);
    const [resumenAnual, setResumenAnual] = useState<IngresoAnual[]>([]);
    const [datosMensuales, setDatosMensuales] = useState<IngresoMensual[]>([]);
    const [listadoMes, setListadoMes] = useState<DetalleVenta[]>([]);
    const [listadoDia, setListadoDia] = useState<DetalleVenta[]>([]);
    
    const [loading, setLoading] = useState(true);

    const mesesNombres = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    const diasSemana = ["LUN", "MAR", "MIE", "JUE", "VIE", "SAB", "DOM"];

    // --- CARGAS DE DATOS ---

    const cargarAnual = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<IngresoAnual[]>(`/ventas/resumen_anual/`, { params: { anio: anioActual } });
            setResumenAnual(res.data);
            const resLista = await api.get<PaginatedResponse<DetalleVenta>>('/ventas/', { params: { anio: anioActual, estado: filtroEstado, limit: 10 } });
            setVentasAnualesRecientes(resLista.data.results || []);
        } catch (e) { setResumenAnual([]); setVentasAnualesRecientes([]); } finally { setLoading(false); }
    }, [anioActual, filtroEstado]);

    const cargarMensual = useCallback(async () => {
        setLoading(true);
        try {
            const resTotales = await api.get<IngresoMensual[]>(`/ventas/resumen_mensual/`, { params: { anio: anioActual, mes: mesSeleccionado } });
            setDatosMensuales(resTotales.data);
            const resDetalle = await api.get<PaginatedResponse<DetalleVenta>>(`/ventas/`, { 
                params: { mes: mesSeleccionado, anio: anioActual, estado: filtroEstado } 
            });
            setListadoMes(resDetalle.data.results || []);
        } catch (e) { setDatosMensuales([]); setListadoMes([]); } finally { setLoading(false); }
    }, [anioActual, mesSeleccionado, filtroEstado]);

    const cargarDiario = useCallback(async () => {
        if (!diaSeleccionado) return;
        setLoading(true);
        try {
            const fechaStr = `${anioActual}-${String(mesSeleccionado).padStart(2, '0')}-${String(diaSeleccionado).padStart(2, '0')}`;
            const res = await api.get<PaginatedResponse<DetalleVenta>>(`/ventas/`, { 
                params: { fecha_venta: fechaStr, estado: filtroEstado } 
            });
            setListadoDia(res.data.results || []);
        } catch (e) { setListadoDia([]); } finally { setLoading(false); }
    }, [anioActual, mesSeleccionado, diaSeleccionado, filtroEstado]);

    useEffect(() => {
        if (vista === 'anual') cargarAnual();
        if (vista === 'mensual') cargarMensual();
        if (vista === 'diaria') cargarDiario();
    }, [vista, filtroEstado, cargarAnual, cargarMensual, cargarDiario]);

    // --- UI HELPERS ---

    const renderSelectorEstados = (titulo: string) => (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 border-b-4 border-emerald-500/30 dark:border-emerald-500/10 pb-6 text-left italic">
            <h2 className="text-2xl font-black text-slate-800 dark:text-white uppercase tracking-tighter">{titulo}</h2>
            {/* BOTONES RESPONSIVOS: flex-wrap para móvil */}
            <div className="flex flex-wrap gap-2 bg-slate-200/50 dark:bg-slate-800 p-1.5 rounded-[20px] border border-slate-200 dark:border-slate-700 w-full md:w-auto">
                {(['borrador', 'completada', 'anulada'] as const).map((est) => (
                    <button 
                        key={est} 
                        onClick={() => { setListadoMes([]); setListadoDia([]); setFiltroEstado(est); }} 
                        className={`flex-1 md:flex-none px-4 md:px-6 py-2.5 rounded-[15px] font-black text-[9px] md:text-[10px] uppercase tracking-widest transition-all ${
                            filtroEstado === est 
                            ? 'bg-emerald-600 text-white shadow-lg scale-105' 
                            : 'text-slate-400 hover:text-emerald-600'
                        }`}
                    >
                        {est}s
                    </button>
                ))}
            </div>
        </div>
    );

    const renderTablaVentas = (data: DetalleVenta[]) => (
        <div className="bg-white dark:bg-slate-900 rounded-[30px] md:rounded-[40px] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden text-left relative italic">
            <div className="overflow-x-auto scrollbar-hide">
                <table className="w-full text-left border-collapse min-w-[900px] md:min-w-full">
                    <thead>
                        <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-[10px] font-black uppercase tracking-[0.15em] border-b border-slate-100 dark:border-slate-800">
                            <th className="sticky left-0 bg-slate-50 dark:bg-slate-800 z-30 px-6 py-5">Ref / ID</th>
                            <th className="px-6 py-5">Fecha Emisión</th>
                            <th className="px-6 py-5">Cliente / Receptor</th>
                            <th className="px-6 py-5 text-right">Total Neto</th>
                            <th className="sticky right-0 bg-slate-50 dark:bg-slate-800 z-30 px-6 py-5 text-center">Acción</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                        {data.map((venta) => (
                            <React.Fragment key={venta.id}>
                                <tr className="hover:bg-blue-50/20 dark:hover:bg-slate-800/40 transition-colors group">
                                    <td className="px-6 py-5"><div className="font-black text-emerald-600 dark:text-emerald-400 text-xs uppercase">VT-{venta.id}</div></td>
                                    <td className="px-6 py-5 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">{new Date(venta.fecha_venta).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })}</td>
                                    <td className="px-6 py-5 font-black text-slate-700 dark:text-slate-200 uppercase text-xs truncate max-w-[200px]">{venta.cliente_nombre}</td>
                                    <td className="px-6 py-5 text-right font-black text-emerald-600 dark:text-emerald-400 text-sm">${Number(venta.monto_total).toLocaleString('es-CL')}</td>
                                    <td className="px-4 py-4 text-center">
                                        <button onClick={() => setVentaDetalleId(ventaDetalleId === venta.id ? null : venta.id)} className="px-4 py-2 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all shadow-sm">Detalles</button>
                                    </td>
                                </tr>
                                {ventaDetalleId === venta.id && (
                                    <tr className="bg-slate-50 dark:bg-slate-800/30"><td colSpan={5} className="p-4 md:p-8"><div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-inner"><table className="w-full text-[11px]"><thead className="bg-emerald-600 text-white font-black uppercase text-[9px]"><tr><th className="p-4">Producto</th><th className="p-4 text-center">Cant.</th><th className="p-4 text-right">Unitario</th><th className="p-4 text-right">Subtotal</th></tr></thead><tbody className="divide-y text-slate-600 dark:text-slate-300 font-bold">{venta.lineas.map((l, i) => (<tr key={i}><td className="p-4">{l.producto_nombre}</td><td className="p-4 text-center">{l.cantidad}</td><td className="p-4 text-right">${Number(l.precio_unitario).toLocaleString()}</td><td className="p-4 text-right font-black text-emerald-600 italic">${Number(l.subtotal).toLocaleString()}</td></tr>))}</tbody></table></div></td></tr>
                                )}
                            </React.Fragment>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );

    // --- VISTAS ---

    const renderAnual = () => (
        <div className="space-y-12 animate-in fade-in duration-500 italic">
            <div className="grid grid-cols-2 md:grid-cols-4 bg-white dark:bg-slate-900 rounded-[40px] overflow-hidden border-4 border-emerald-600 shadow-2xl">
                {mesesNombres.map((nombre, index) => {
                    const total = resumenAnual.find(d => d.mes === index + 1)?.total || 0;
                    return (
                        <div key={nombre} onClick={() => { setVista('mensual'); setMesSeleccionado(index + 1); }}
                             className="h-32 md:h-40 border-r border-b border-emerald-100 dark:border-emerald-900/30 hover:bg-emerald-50 transition-all p-5 cursor-pointer flex flex-col justify-between group">
                            <span className="text-[11px] font-black text-emerald-800 dark:text-emerald-500 uppercase tracking-widest text-center border-b border-emerald-100 pb-2">{nombre}</span>
                            <p className="text-xl md:text-3xl font-black text-emerald-600 dark:text-emerald-400 text-right tracking-tighter italic">
                                ${Number(total).toLocaleString('es-CL')}
                            </p>
                        </div>
                    );
                })}
            </div>
            <div className="mt-16">{renderSelectorEstados("Ventas Recientes Globales")}{renderTablaVentas(ventasAnualesRecientes)}</div>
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
                <div key={dia} onClick={() => { setListadoDia([]); setDiaSeleccionado(dia); setVista('diaria'); }} 
                    className="h-28 md:h-40 border-r border-b border-slate-100 dark:border-slate-800 p-3 md:p-5 flex flex-col justify-between hover:bg-emerald-500/10 cursor-pointer bg-white dark:bg-slate-900 transition-all group overflow-hidden text-left italic">
                    <span className="font-black text-slate-300 dark:text-slate-700 text-xl md:text-2xl group-hover:text-emerald-500 transition-colors">{dia}</span>
                    {Number(total) > 0 && (
                        <div className="text-right">
                            <p className="text-sm md:text-xl font-black text-emerald-600 dark:text-emerald-400 leading-none tracking-tighter">
                                ${Number(total).toLocaleString('es-CL')}
                            </p>
                            <div className="h-1.5 w-10 bg-emerald-500 ml-auto mt-2 rounded-full opacity-60 group-hover:w-full transition-all duration-500"></div>
                        </div>
                    )}
                </div>
            );
        }

        return (
            <div className="space-y-8 animate-in slide-in-from-right duration-500 text-left italic">
                <button onClick={() => setVista('anual')} className="text-emerald-600 font-black text-[10px] uppercase tracking-widest flex items-center gap-2 group"><ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform"/> Volver al Anual</button>
                <div className="bg-white dark:bg-slate-900 border-4 border-emerald-600 rounded-[40px] shadow-2xl overflow-hidden flex flex-col">
                    <div className="bg-emerald-600 p-6 text-center shadow-lg"><span className="text-white font-black text-3xl md:text-4xl uppercase tracking-[0.3em] italic">{mesesNombres[mesSeleccionado - 1]}</span></div>
                    <div className="grid grid-cols-7 text-center py-4 bg-emerald-50 dark:bg-slate-950/50 border-b border-emerald-100 dark:border-emerald-800 font-black uppercase text-xs text-emerald-800 tracking-widest">{diasSemana.map(d => <div key={d}>{d}</div>)}</div>
                    <div className="grid grid-cols-7 bg-slate-100 dark:bg-slate-800">{celdas}</div>
                </div>
                <div className="mt-16">{renderSelectorEstados(`Operaciones de ${mesesNombres[mesSeleccionado-1]}`)}{renderTablaVentas(listadoMes)}</div>
            </div>
        );
    };

    const renderDiaria = () => {
        const totalDia = listadoDia.reduce((acc, curr) => acc + Number(curr.monto_total), 0);

        return (
            <div className="space-y-10 animate-in fade-in duration-500 text-left italic">
                <button onClick={() => setVista('mensual')} className="text-emerald-600 font-black text-[10px] uppercase tracking-widest flex items-center gap-2 group italic"><ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform"/> Volver al Mes</button>
                <div className="bg-emerald-900 dark:bg-emerald-950 p-8 md:p-12 rounded-[40px] text-white shadow-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b-8 border-emerald-500">
                    <div><h2 className="text-5xl md:text-7xl font-black uppercase tracking-tighter italic leading-none">{diaSeleccionado} {mesesNombres[mesSeleccionado-1]}</h2><p className="text-emerald-400 font-bold text-[10px] tracking-[0.5em] mt-4 uppercase">{anioActual}</p></div>
                    <div className="bg-white/10 p-6 md:p-8 rounded-[35px] border border-white/20 text-right backdrop-blur-md shadow-xl"><p className="text-[10px] font-black uppercase opacity-60 tracking-widest mb-1">Ingresos del Día</p><p className="text-4xl md:text-6xl font-black italic tracking-tighter">${totalDia.toLocaleString('es-CL')}</p></div>
                </div>
                <div className="mt-10">{renderSelectorEstados(`Ventas del Día ${diaSeleccionado}`)}{renderTablaVentas(listadoDia)}</div>
            </div>
        );
    };

    return (
        <div className="p-4 md:p-10 bg-slate-50 dark:bg-slate-950 min-h-screen transition-all duration-300 overflow-x-hidden italic">
            {mostrarForm && <VentaForm onClose={() => setMostrarForm(false)} onSuccess={() => cargarAnual()} />}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12 border-b-8 border-emerald-600 pb-8 text-left">
                <div><h1 className="text-5xl md:text-7xl font-black text-slate-800 dark:text-white uppercase tracking-tighter leading-none italic">Ventas</h1><p className="text-slate-400 font-black uppercase text-[10px] tracking-[0.5em] mt-4">{anioActual}</p></div>
                {vista === 'anual' && (
                    <div className="flex flex-wrap gap-4 w-full md:w-auto">
                        <div className="flex items-center bg-white dark:bg-slate-900 border-4 border-emerald-600 rounded-2xl overflow-hidden h-14 md:h-16 shadow-lg">
                            <button onClick={() => setAnioActual(a => a - 1)} className="px-4 hover:bg-emerald-50 text-emerald-900 dark:text-emerald-400 transition-colors"><ChevronLeft size={24}/></button>
                            <span className="px-6 md:px-10 font-black text-xl text-emerald-900 dark:text-white border-x-4 border-emerald-100 dark:border-emerald-800">{anioActual}</span>
                            <button onClick={() => setAnioActual(a => a + 1)} className="px-4 hover:bg-emerald-50 text-emerald-900 dark:text-emerald-400 transition-colors"><ChevronRight size={24}/></button>
                        </div>
                        <button onClick={() => setMostrarForm(true)} className="flex-1 md:flex-none bg-emerald-600 hover:bg-emerald-700 text-white px-10 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-2xl active:scale-95 transition-all"><Plus size={20} className="inline mr-2"/> Nueva Venta</button>
                    </div>
                )}
            </div>
            {loading && vista !== 'diaria' && vista !== 'mensual' ? (
                <div className="flex flex-col items-center justify-center py-48"><div className="w-16 h-16 border-8 border-slate-200 border-t-emerald-600 rounded-full animate-spin"></div></div>
            ) : (
                vista === 'anual' ? renderAnual() : vista === 'mensual' ? renderMensual() : renderDiaria()
            )}
        </div>
    );
};

export default VentasDashboard;