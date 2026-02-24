import React, { useState, useEffect } from 'react';
import api from '../../api/api';
import { X, Save, User, Hash, Mail, Phone, MapPin, RotateCw } from 'lucide-react';

interface Props {
    cliente?: any; 
    onClose: () => void;
    onSuccess: () => void;
}

const ClienteForm: React.FC<Props> = ({ cliente, onClose, onSuccess }) => {
    const [formData, setFormData] = useState({
        nombre: '', rut: '', email: '', telefono: '', direccion: ''
    });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (cliente) setFormData(cliente);
    }, [cliente]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            if (cliente) await api.put(`/clientes/${cliente.id}/`, formData);
            else await api.post('/clientes/', formData);
            onSuccess();
            onClose();
        } catch (error: any) {
            alert("Error: " + JSON.stringify(error.response?.data || "Fallo servidor"));
        } finally { setLoading(false); }
    };

    // CORRECCIÓN: text-slate-900 para modo claro y dark:text-white para modo oscuro
    const inputClasses = "w-full pl-12 pr-6 py-4 bg-slate-50 dark:bg-slate-950 border-4 border-slate-100 dark:border-slate-800 rounded-[20px] font-black text-sm uppercase focus:border-blue-500 outline-none transition-all text-slate-900 dark:text-white italic placeholder:text-slate-400";
    const labelClasses = "text-[10px] font-black uppercase text-slate-500 dark:text-slate-400 ml-4 mb-2 block tracking-widest";

    return (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center z-[100] p-4 italic">
            <div className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-[3rem] shadow-2xl border-4 border-blue-600 dark:border-blue-900 overflow-hidden animate-in zoom-in duration-300">
                
                {/* CABECERA (Fondo sólido para contraste) */}
                <div className="bg-blue-600 dark:bg-blue-900 p-8 text-white flex justify-between items-center">
                    <div>
                        <h2 className="text-3xl font-black uppercase tracking-tighter leading-none">
                            {cliente ? 'Actualizar' : 'Registrar'}
                        </h2>
                        <p className="text-[10px] font-bold text-blue-200 tracking-widest mt-2 uppercase">Entrada de Datos</p>
                    </div>
                    <button onClick={onClose} className="p-3 hover:rotate-90 hover:bg-white/10 rounded-full transition-all">
                        <X size={28} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-10 space-y-6 text-left overflow-y-auto max-h-[75vh] scrollbar-hide">
                    <div className="space-y-6">
                        {/* NOMBRE */}
                        <div>
                            <label className={labelClasses}>Razón Social / Nombre Completo</label>
                            <div className="relative">
                                <User className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-600" size={20} />
                                <input required type="text" className={inputClasses} placeholder="ESCRIBIR NOMBRE..."
                                    value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value.toUpperCase()})} />
                            </div>
                        </div>

                        {/* RUT */}
                        <div>
                            <label className={labelClasses}>RUT / IDENTIFICACIÓN (SIN PUNTOS)</label>
                            <div className="relative">
                                <Hash className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-600" size={20} />
                                <input required type="text" className={inputClasses} placeholder="12345678-9..."
                                    value={formData.rut} onChange={e => setFormData({...formData, rut: e.target.value})} />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* EMAIL */}
                            <div>
                                <label className={labelClasses}>Email Corporativo</label>
                                <div className="relative">
                                    <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-600" size={20} />
                                    <input required type="email" className={inputClasses} placeholder="CORREO@..."
                                        value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                                </div>
                            </div>
                            {/* TELEFONO */}
                            <div>
                                <label className={labelClasses}>Teléfono</label>
                                <div className="relative">
                                    <Phone className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-600" size={20} />
                                    <input type="text" className={inputClasses} placeholder="+569..."
                                        value={formData.telefono || ''} onChange={e => setFormData({...formData, telefono: e.target.value})} />
                                </div>
                            </div>
                        </div>

                        {/* DIRECCION */}
                        <div>
                            <label className={labelClasses}>Dirección de Facturación</label>
                            <div className="relative">
                                <MapPin className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-600" size={20} />
                                <input required type="text" className={inputClasses} placeholder="DIRECCIÓN COMPLETA..."
                                    value={formData.direccion} onChange={e => setFormData({...formData, direccion: e.target.value.toUpperCase()})} />
                            </div>
                        </div>
                    </div>

                    <div className="pt-8 flex gap-4">
                        {/* BOTÓN CANCELAR: Color gris oscuro para modo claro */}
                        <button type="button" onClick={onClose} className="flex-1 py-5 font-black text-xs uppercase tracking-widest text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-all">
                            Cancelar
                        </button>
                        
                        {/* BOTÓN SUBMIT */}
                        <button 
                            type="submit" 
                            disabled={loading} 
                            className="flex-[2] py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-[20px] font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 shadow-2xl active:scale-95 disabled:opacity-50 transition-all"
                        >
                            {loading ? <RotateCw className="animate-spin" size={20}/> : <Save size={20} />} 
                            {cliente ? 'Actualizar' : 'Registrar'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ClienteForm;