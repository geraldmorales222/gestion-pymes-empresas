import React, { useState, useEffect, useCallback } from 'react'; 
import api, { PaginatedResponse, Cliente } from '../../api/api';
import { 
    Trash2, Edit3, UserMinus, UserCheck, Plus, RotateCw, X, Search, Mail, Phone, MapPin 
} from 'lucide-react';
import ClienteForm from './ClienteForm';

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

const ClientesDashboard: React.FC = () => {
    const [clientes, setClientes] = useState<Cliente[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [showForm, setShowForm] = useState<boolean>(false);
    const [selectedCliente, setSelectedCliente] = useState<Cliente | undefined>(undefined);

    const [searchTerm, setSearchTerm] = useState<string>('');
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [totalPages, setTotalPages] = useState<number>(1);
    const debouncedSearchTerm = useDebouncedValue(searchTerm, 500);

    const API_PATH = '/clientes/';

    const loadClientes = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            params.append('page', currentPage.toString());
            
            // Si hay búsqueda, la enviamos a la API
            if (debouncedSearchTerm) params.append('search', debouncedSearchTerm);

            const response = await api.get<PaginatedResponse<Cliente>>(`${API_PATH}?${params.toString()}`);
            
            let resultadosApi = response.data.results;

            // 🚀 FILTRO RADICAL DE FRONTEND: 
            // Forzamos que el nombre EMPIECE con lo que el usuario escribió.
            if (debouncedSearchTerm) {
                const query = debouncedSearchTerm.toLowerCase();
                resultadosApi = resultadosApi.filter(c => 
                    // Comprueba si el nombre empieza con la búsqueda
                    c.nombre.toLowerCase().startsWith(query) || 
                    // O si el RUT empieza con la búsqueda
                    c.rut.toLowerCase().startsWith(query)
                );
            }

            setClientes(resultadosApi);
            setTotalPages(Math.max(1, Math.ceil(response.data.count / 50)));
        } catch (err: any) {
            setStatusMessage("🛑 Error de conexión.");
        } finally {
            setLoading(false);
        }
    }, [debouncedSearchTerm, currentPage]);

    useEffect(() => { loadClientes(); }, [loadClientes]);

    const toggleEstado = async (id: number) => {
        try {
            await api.post(`${API_PATH}${id}/cambiar_estado/`);
            loadClientes();
            setStatusMessage("✅ Estado actualizado.");
            setTimeout(() => setStatusMessage(null), 3000);
        } catch (err) { setStatusMessage("🛑 Error al cambiar estado."); }
    };

    const handleDelete = async (id: number, nombre: string) => {
        if (!window.confirm(`¿Eliminar a ${nombre}?`)) return;
        try {
            await api.delete(`${API_PATH}${id}/`);
            setStatusMessage(`✅ Cliente eliminado.`);
            loadClientes();
        } catch (err) { setStatusMessage("🛑 Error: Cliente con historial."); }
    };

    return (
        <div className="p-4 md:p-10 bg-slate-50 dark:bg-slate-950 min-h-screen transition-all duration-300 italic">
            {/* HEADER */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12 border-b-8 border-blue-600 dark:border-blue-900 pb-8 text-left">
                <div>
                    <h1 className="text-5xl md:text-7xl font-black text-slate-800 dark:text-white uppercase tracking-tighter leading-none">Clientes</h1>
                    <p className="text-slate-400 font-black uppercase text-[10px] tracking-[0.5em] mt-4">Cartera de Activos / {new Date().getFullYear()}</p>
                </div>
                <button 
                    onClick={() => { setSelectedCliente(undefined); setShowForm(true); }}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-10 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-2xl active:scale-95 transition-all flex items-center gap-3"
                >
                    <Plus size={20}/> Nuevo Cliente
                </button>
            </div>

            {/* BUSCADOR Y ALERTAS */}
            <div className="flex flex-col md:flex-row gap-4 mb-8">
                <div className="relative flex-grow">
                    {/* Icono con color adaptable */}
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" size={20}/>
                    <input
                        type="text"
                        placeholder="BUSCAR POR NOMBRE, RUT O EMAIL..."
                        className="w-full pl-14 pr-6 py-5 bg-white dark:bg-slate-900 border-4 border-slate-100 dark:border-slate-800 rounded-[25px] font-black text-sm uppercase outline-none focus:border-blue-500 transition-all shadow-lg 
                        /* COLORES DE TEXTO CORREGIDOS */
                        text-slate-900 dark:text-white 
                        placeholder:text-slate-400 dark:placeholder:text-slate-600"
                        value={searchTerm}
                        onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
                    />
                </div>
                <button onClick={loadClientes} className="p-5 bg-white dark:bg-slate-900 border-4 border-slate-100 dark:border-slate-800 rounded-[25px] text-blue-600 dark:text-blue-400 hover:scale-105 transition-all shadow-lg active:scale-95">
                    <RotateCw size={24} className={loading ? 'animate-spin' : ''}/>
                </button>
            </div>

            {statusMessage && (
                <div className={`mb-8 p-5 rounded-[20px] font-black uppercase text-xs tracking-widest border-l-8 animate-in slide-in-from-top-4 ${statusMessage.startsWith('✅') ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-500 text-emerald-700' : 'bg-red-50 dark:bg-red-900/20 border-red-500 text-red-700'}`}>
                    {statusMessage}
                </div>
            )}

            {/* TABLA RESPONSIVA (Triple Fijación) */}
            <div className="bg-white dark:bg-slate-900 rounded-[35px] md:rounded-[45px] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden text-left relative">
                <div className="overflow-x-auto scrollbar-hide">
                    <table className="w-full text-left border-collapse min-w-[1000px] md:min-w-full">
                        <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-[10px] font-black uppercase tracking-[0.15em] border-b border-slate-100 dark:border-slate-800">
                                <th className="sticky left-0 bg-slate-50 dark:bg-slate-800 z-30 px-8 py-6">Estado</th>
                                <th className="px-8 py-6">Cliente / Identificación</th>
                                <th className="px-8 py-6">Información de Contacto</th>
                                <th className="px-8 py-6">Ubicación</th>
                                <th className="sticky right-0 bg-slate-50 dark:bg-slate-800 z-30 px-8 py-6 text-center">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                            {loading ? (
                                <tr><td colSpan={5} className="p-20 text-center font-black text-slate-300 uppercase animate-pulse">Sincronizando...</td></tr>
                            ) : clientes.map((c) => (
                                <tr key={c.id} className="hover:bg-blue-50/20 dark:hover:bg-slate-800/40 transition-colors group">
                                    <td className="sticky left-0 bg-white dark:bg-slate-900 z-20 px-8 py-6 border-r border-slate-50 dark:border-slate-800">
                                        <span className={`px-4 py-1.5 rounded-lg text-[9px] font-black tracking-widest ${c.activo ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-500'}`}>
                                            {c.activo ? 'ACTIVO' : 'SUSPENDIDO'}
                                        </span>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="font-black text-slate-700 dark:text-slate-200 uppercase text-sm">{c.nombre}</div>
                                        <div className="text-[10px] text-slate-400 font-bold mt-1 tracking-widest">{c.rut}</div>
                                    </td>
                                    <td className="px-8 py-6 text-xs font-bold text-slate-500 dark:text-slate-400 space-y-1">
                                        <div className="flex items-center gap-2"><Mail size={14}/> {c.email}</div>
                                        <div className="flex items-center gap-2 text-blue-600"><Phone size={14}/> {c.telefono || 'SIN TELÉFONO'}</div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="flex items-start gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">
                                            <MapPin size={14} className="mt-0.5 shrink-0"/> 
                                            <span className="max-w-[200px]">{c.direccion}</span>
                                        </div>
                                    </td>
                                    <td className="sticky right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md z-20 px-8 py-6 text-center border-l border-slate-50 dark:border-slate-800">
                                        <div className="flex justify-center gap-3">
                                            <button onClick={() => { setSelectedCliente(c); setShowForm(true); }} className="p-3 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl hover:scale-110 transition-all"><Edit3 size={18}/></button>
                                            <button onClick={() => toggleEstado(c.id!)} className={`p-3 rounded-xl hover:scale-110 transition-all ${c.activo ? 'bg-red-50 dark:bg-red-900/30 text-red-600' : 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600'}`}>
                                                {c.activo ? <UserMinus size={18}/> : <UserCheck size={18}/>}
                                            </button>
                                            <button onClick={() => handleDelete(c.id!, c.nombre)} className="p-3 bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-red-500 rounded-xl hover:scale-110 transition-all"><Trash2 size={18}/></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* PAGINACIÓN */}
            <div className="mt-12 flex justify-center items-center gap-8 font-black text-xs uppercase tracking-[0.3em]">
                <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)} className="p-4 bg-white dark:bg-slate-900 rounded-2xl shadow-md disabled:opacity-30 active:scale-90 transition-all hover:text-blue-600">ANTERIOR</button>
                <span className="text-slate-400">Pág. <span className="text-blue-600">{currentPage}</span> / {totalPages}</span>
                <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)} className="p-4 bg-white dark:bg-slate-900 rounded-2xl shadow-md disabled:opacity-30 active:scale-90 transition-all hover:text-blue-600">SIGUIENTE</button>
            </div>

            {showForm && (
                <ClienteForm 
                    cliente={selectedCliente} 
                    onClose={() => setShowForm(false)} 
                    onSuccess={() => { loadClientes(); setShowForm(false); }} 
                />
            )}
        </div>
    );
};

export default ClientesDashboard;