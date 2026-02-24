import React, { useState, useEffect, useCallback } from 'react'; 
import api, { Proveedor, PaginatedResponse } from '../../api/api';
import { 
    Trash2, Edit3, Plus, RotateCw, X, Search, Mail, Phone, MapPin, Tag 
} from 'lucide-react';

const ESTADOS = [
    { value: 'activo', label: 'Activo' },
    { value: 'inactivo', label: 'Inactivo' },
    { value: 'suspendido', label: 'Suspendido' },
];

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

const ProveedoresView: React.FC = () => {
    const [proveedores, setProveedores] = useState<Proveedor[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [showForm, setShowForm] = useState<boolean>(false);
    const [editingId, setEditingId] = useState<number | null>(null);

    const [searchTerm, setSearchTerm] = useState<string>('');
    const [filterStatus, setFilterStatus] = useState<'all' | 'activo' | 'inactivo' | 'suspendido'>('all');
    const debouncedSearchTerm = useDebouncedValue(searchTerm, 500);

    const [formData, setFormData] = useState({
        nombre: '', rut: '', email: '', telefono: '', direccion: '', rubro: '', 
        estado: 'activo' as 'activo' | 'inactivo' | 'suspendido', motivo_estado: ''
    });

    const API_PATH = '/proveedores/';

    const loadProveedores = useCallback(async () => {
        setLoading(true);
        try {
            const response = await api.get<PaginatedResponse<Proveedor>>(API_PATH, {
                params: {
                    search: debouncedSearchTerm || undefined,
                    estado: filterStatus !== 'all' ? filterStatus : undefined
                }
            });
            
            let results = response.data.results || (response.data as unknown as Proveedor[]);
            
            // Filtro estricto: Debe EMPEZAR con la letra buscada
            if (debouncedSearchTerm) {
                results = results.filter(p => 
                    p.nombre.toLowerCase().startsWith(debouncedSearchTerm.toLowerCase())
                );
            }
            
            setProveedores(Array.isArray(results) ? results : []);
        } catch (err: any) {
            setStatusMessage("🛑 Error de conexión.");
        } finally {
            setLoading(false);
        }
    }, [debouncedSearchTerm, filterStatus]);

    useEffect(() => { loadProveedores(); }, [loadProveedores]);

    const handleCloseForm = () => {
        setEditingId(null);
        setFormData({ nombre: '', rut: '', email: '', telefono: '', direccion: '', rubro: '', estado: 'activo', motivo_estado: '' });
        setShowForm(false);
    };

    const handleEditClick = (p: Proveedor) => {
        setFormData({
            nombre: p.nombre, rut: p.rut || '', email: p.email || '',
            telefono: p.telefono || '', direccion: p.direccion || '',
            rubro: p.rubro || '', estado: p.estado, motivo_estado: p.motivo_estado || ''
        });
        setEditingId(p.id!);
        setShowForm(true);
    };

    const handleDelete = async (id: number, nombre: string) => {
        if (!window.confirm(`¿Eliminar a ${nombre}?`)) return;
        try {
            await api.delete(`${API_PATH}${id}/`);
            setStatusMessage(`✅ Proveedor eliminado.`);
            loadProveedores();
            setTimeout(() => setStatusMessage(null), 3000);
        } catch (err) { setStatusMessage("🛑 Error al eliminar."); }
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editingId) await api.put(`${API_PATH}${editingId}/`, formData);
            else await api.post(API_PATH, formData);
            handleCloseForm();
            loadProveedores();
            setStatusMessage(`✅ Guardado con éxito.`);
            setTimeout(() => setStatusMessage(null), 3000);
        } catch (err) { setStatusMessage("🛑 Error al guardar."); }
    };

    const inputClasses = "w-full pl-12 pr-6 py-4 bg-slate-50 dark:bg-slate-950 border-4 border-slate-200 dark:border-slate-800 rounded-[20px] font-black text-sm uppercase focus:border-blue-500 outline-none transition-all text-slate-900 dark:text-white italic placeholder:text-slate-400 dark:placeholder:text-slate-600";
    const labelClasses = "text-[10px] font-black uppercase text-slate-600 dark:text-slate-400 ml-4 mb-2 block tracking-widest";

    return (
        <div className="p-4 md:p-10 bg-slate-50 dark:bg-slate-950 min-h-screen transition-all duration-300 italic">
            {/* HEADER */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12 border-b-8 border-blue-600 dark:border-blue-900 pb-8 text-left">
                <div>
                    <h1 className="text-5xl md:text-7xl font-black text-slate-800 dark:text-white uppercase tracking-tighter leading-none">Proveedores</h1>
                    <p className="text-slate-400 font-black uppercase text-[10px] tracking-[0.5em] mt-4">Gestión de Maestros / {new Date().getFullYear()}</p>
                </div>
                <button 
                    onClick={() => { setEditingId(null); setShowForm(true); }}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-10 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-2xl active:scale-95 transition-all flex items-center gap-3"
                >
                    <Plus size={20}/> Nuevo Proveedor
                </button>
            </div>

            {/* BUSCADOR */}
            <div className="flex flex-col md:flex-row gap-4 mb-8">
                <div className="relative flex-grow">
                    <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500" size={20}/>
                    <input
                        type="text"
                        placeholder="BUSCAR (EJ: JAMON...)"
                        className="w-full pl-14 pr-6 py-5 bg-white dark:bg-slate-900 border-4 border-slate-200 dark:border-slate-800 rounded-[25px] font-black text-sm uppercase outline-none focus:border-blue-500 transition-all shadow-lg text-slate-900 dark:text-white"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <button onClick={loadProveedores} className="p-5 bg-white dark:bg-slate-900 border-4 border-slate-100 dark:border-slate-800 rounded-[25px] text-blue-600 hover:scale-105 transition-all shadow-lg active:scale-95">
                    <RotateCw size={24} className={loading ? 'animate-spin' : ''}/>
                </button>
            </div>

            {/* TABLA */}
            <div className="bg-white dark:bg-slate-900 rounded-[35px] md:rounded-[45px] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden text-left relative">
                <div className="overflow-x-auto scrollbar-hide">
                    <table className="w-full text-left border-collapse min-w-[1000px] md:min-w-full">
                        <thead>
                            <tr className="bg-slate-100 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 text-[10px] font-black uppercase tracking-[0.15em] border-b border-slate-200 dark:border-slate-800">
                                <th className="sticky left-0 bg-slate-100 dark:bg-slate-800 z-30 px-8 py-6">Estado</th>
                                <th className="px-8 py-6">Proveedor / ID</th>
                                <th className="px-8 py-6">Rubro Principal</th>
                                <th className="px-8 py-6">Contacto</th>
                                <th className="sticky right-0 bg-slate-100 dark:bg-slate-800 z-30 px-8 py-6 text-center">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {proveedores.map((p) => (
                                <tr key={p.id} className="hover:bg-blue-50/20 dark:hover:bg-slate-800/40 transition-colors group">
                                    <td className="sticky left-0 bg-white dark:bg-slate-900 z-20 px-8 py-6 border-r border-slate-50 dark:border-slate-800">
                                        <span className={`px-4 py-1.5 rounded-lg text-[9px] font-black tracking-widest ${p.estado === 'activo' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30' : 'bg-red-100 text-red-700'}`}>
                                            {p.estado.toUpperCase()}
                                        </span>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="font-black text-slate-900 dark:text-slate-200 uppercase text-sm">{p.nombre}</div>
                                        <div className="text-[10px] text-slate-400 font-bold mt-1 tracking-widest">{p.rut}</div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-400 rounded-lg text-[10px] font-black uppercase tracking-wider">{p.rubro}</span>
                                    </td>
                                    <td className="px-8 py-6 text-xs font-bold text-slate-600 dark:text-slate-400 space-y-1">
                                        <div className="flex items-center gap-2"><Mail size={14} className="text-blue-600"/> {p.email}</div>
                                        <div className="flex items-center gap-2 text-blue-600"><Phone size={14} className="text-blue-600"/> {p.telefono}</div>
                                    </td>
                                    <td className="sticky right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md z-20 px-8 py-6 text-center border-l border-slate-50 dark:border-slate-800">
                                        <div className="flex justify-center gap-3">
                                            <button onClick={() => handleEditClick(p)} className="p-3 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-xl hover:scale-110 transition-all"><Edit3 size={18}/></button>
                                            <button onClick={() => handleDelete(p.id!, p.nombre)} className="p-3 bg-red-50 dark:bg-red-900/30 text-red-600 rounded-xl hover:scale-110 transition-all"><Trash2 size={18}/></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* MODAL CON PLACEHOLDERS DE EJEMPLO */}
            {showForm && (
                <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-[100] p-4">
                    <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-[3rem] shadow-2xl border-4 border-blue-600 dark:border-blue-900 overflow-hidden animate-in zoom-in duration-300">
                        <div className="bg-blue-600 dark:bg-blue-900 p-8 text-white flex justify-between items-center">
                            <div>
                                <h2 className="text-3xl font-black uppercase tracking-tighter leading-none">{editingId ? 'Editar' : 'Nuevo'} Proveedor</h2>
                                <p className="text-[10px] font-bold text-blue-200 tracking-widest mt-2 uppercase">Entrada de Maestros</p>
                            </div>
                            <button onClick={handleCloseForm} className="p-3 hover:rotate-90 hover:bg-white/10 rounded-full transition-all"><X size={28} /></button>
                        </div>

                        <form onSubmit={handleFormSubmit} className="p-10 space-y-6 text-left overflow-y-auto max-h-[75vh] scrollbar-hide">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-6">
                                    <div>
                                        <label className={labelClasses}>Razón Social</label>
                                        <div className="relative">
                                            <Tag className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-600" size={20} />
                                            <input required type="text" className={inputClasses} placeholder="ESCRIBIR NOMBRE..." value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value.toUpperCase()})} />
                                        </div>
                                    </div>
                                    <div>
                                        <label className={labelClasses}>RUT / TAX ID</label>
                                        <div className="relative">
                                            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-600" size={20} />
                                            <input type="text" className={inputClasses} placeholder="12.345.678-9..." value={formData.rut} onChange={e => setFormData({...formData, rut: e.target.value})} />
                                        </div>
                                    </div>
                                    <div>
                                        <label className={labelClasses}>Rubro Principal</label>
                                        <div className="relative">
                                            <Plus className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-600" size={20} />
                                            <input type="text" className={inputClasses} placeholder="EJ: ALIMENTOS, LOGÍSTICA..." value={formData.rubro} onChange={e => setFormData({...formData, rubro: e.target.value.toUpperCase()})} />
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-6">
                                    <div>
                                        <label className={labelClasses}>Email de contacto</label>
                                        <div className="relative">
                                            <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-600" size={20} />
                                            <input type="email" className={inputClasses} placeholder="CORREO@PROVEEDOR.CL" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                                        </div>
                                    </div>
                                    <div>
                                        <label className={labelClasses}>Teléfono</label>
                                        <div className="relative">
                                            <Phone className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-600" size={20} />
                                            <input type="text" className={inputClasses} placeholder="+56 9..." value={formData.telefono} onChange={e => setFormData({...formData, telefono: e.target.value})} />
                                        </div>
                                    </div>
                                    <div>
                                        <label className={labelClasses}>Estado Operativo</label>
                                        <select className={inputClasses} value={formData.estado} onChange={e => setFormData({...formData, estado: e.target.value as any})}>
                                            {ESTADOS.map(s => <option key={s.value} value={s.value}>{s.label.toUpperCase()}</option>)}
                                        </select>
                                    </div>
                                </div>
                            </div>
                            <div>
                                <label className={labelClasses}>Dirección Comercial</label>
                                <div className="relative">
                                    <MapPin className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-600" size={20} />
                                    <input type="text" className={inputClasses} placeholder="CALLE, NÚMERO, CIUDAD..." value={formData.direccion} onChange={e => setFormData({...formData, direccion: e.target.value.toUpperCase()})} />
                                </div>
                            </div>
                            <div className="pt-8 flex gap-4">
                                <button type="button" onClick={handleCloseForm} className="flex-1 py-5 font-black text-xs uppercase tracking-widest text-slate-600 hover:bg-slate-100 rounded-2xl transition-all">Cancelar</button>
                                <button type="submit" className="flex-[2] py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-[20px] font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 shadow-2xl active:scale-95 transition-all">
                                    {editingId ? 'Actualizar Sistema' : 'Finalizar Registro'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProveedoresView;