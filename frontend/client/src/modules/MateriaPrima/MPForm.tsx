// src/modules/MateriaPrima/MPForm.tsx

import React, { useState, useEffect } from 'react';
import { MateriaPrimaService, MateriaPrima } from '../../api/api'; 

// Definimos el tipo de Props que recibirá el formulario
interface MPFormProps {
    onSuccessfulSubmit: () => void;
    onClose: () => void; // Función para cerrar/cancelar
    initialData: MateriaPrima | null; // Datos del registro a editar
}

// Valores iniciales (para modo crear)
const initialFormData: Omit<MateriaPrima, 'id'> = {
    nombre: '',
    unidad_medida: '',
    stock_actual: 0,
    stock_minimo: 0,
    costo_unitario: 0, 
    nombre_proveedor: '', 
    ultima_fecha_compra: '',
};
const MPForm: React.FC<MPFormProps> = ({ onSuccessfulSubmit, onClose, initialData }) => {
    
    const [formData, setFormData] = useState<Omit<MateriaPrima, 'id'>>(initialFormData);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
    
    // Determina si estamos en modo edición (si initialData existe y tiene ID)
    const isEditMode = initialData !== null && initialData.id !== undefined;

    // Cargar datos si estamos en modo edición
    useEffect(() => {
        if (initialData) {
            setFormData({
                nombre: initialData.nombre,
                unidad_medida: initialData.unidad_medida,
                // Aseguramos la conversión a número
                stock_actual: initialData.stock_actual,
                stock_minimo: initialData.stock_minimo,
                costo_unitario: initialData.costo_unitario,
                ultima_fecha_compra: initialData.ultima_fecha_compra || '', 
                nombre_proveedor: initialData.nombre_proveedor || '',
            });
        } else {
            setFormData(initialFormData); // Limpiar si salimos del modo edición
        }
    }, [initialData]); 

    // Maneja los cambios en los inputs
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData({
            ...formData,
            [name]: ['stock_actual', 'stock_minimo', 'costo_unitario'].includes(name)
                ? parseFloat(value) || 0 
                : value, // Mantener el valor original si no es un número válido
        });
    };

    // Función que maneja el envío (POST o PUT)
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault(); 
        if (!formData.nombre) return setStatusMessage("⚠️ El nombre es obligatorio.");

        setIsSubmitting(true);
        setStatusMessage(null);

        try {
            if (isEditMode) {
                // 🛑 CRÍTICO: MODO EDICIÓN (PUT)
                const mpId = initialData!.id; 

                if (typeof mpId !== 'number' || mpId <= 0) {
                     // Si el ID es inválido, mostramos un error en el cliente
                    throw new Error("ID de registro inválido. No se puede actualizar."); 
                }

                const dataToUpdate: MateriaPrima = { 
                    ...formData, 
                    id: mpId
                }; 
                
                // Llama a la función PUT con el ID y los datos
                await MateriaPrimaService.updateMateriaPrima(mpId, dataToUpdate);
                setStatusMessage(`✅ Registro ID ${mpId} actualizado con éxito.`);
            } else {
                // MODO CREAR (POST)
                await MateriaPrimaService.createMateriaPrima(formData);
                setStatusMessage(`✅ Nuevo registro creado con éxito.`);
            }
            
            setFormData(initialFormData); 
            onSuccessfulSubmit(); // Cierra formulario y recarga lista
            
        } catch (error) {
            console.error("Error al procesar la materia prima:", error);
            // Captura el error para mostrarlo al usuario
            setStatusMessage(`🛑 Error al ${isEditMode ? 'actualizar' : 'crear'} el registro. Revise si Django aceptó los datos.`);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="mp-form-container">
            <h3>{isEditMode ? `Editar Materia Prima (ID: ${initialData?.id})` : 'Registrar Nueva Materia Prima'}</h3>
            
            {statusMessage && <div className={`message ${statusMessage.startsWith('✅') ? 'success' : 'error'}`}>{statusMessage}</div>}

            <form onSubmit={handleSubmit}>
                <label>Nombre:</label>
                <input type="text" name="nombre" value={formData.nombre} onChange={handleChange} required />
                
                <label>Unidad de Medida (Ej: Kg, L, Uni):</label>
                <input type="text" name="unidad_medida" value={formData.unidad_medida} onChange={handleChange} required />
                
                <label>Stock Actual:</label>
                <input type="number" name="stock_actual" value={formData.stock_actual} onChange={handleChange} step="1" min="0" required />
                
                <label>Stock Mínimo de Alerta:</label>
                <input type="number" name="stock_minimo" value={formData.stock_minimo} onChange={handleChange} step="1" min="0" required />

                <label>Costo Unitario ($):</label>
                <input type="number" name="costo_unitario" value={formData.costo_unitario} onChange={handleChange} step="1" min="0" required />
                
                <div className="form-group">
                <label htmlFor="nombre_proveedor">Nombre del Proveedor:</label>
                <input
                    id="nombre_proveedor"
                    type="text"
                    name="nombre_proveedor"
                    value={formData.nombre_proveedor || ''}
                    onChange={handleChange}
                />
                </div>
                
                {/* 🛑 CAMPO: Última Fecha de Compra */}
                <div className="form-group">
                    <label htmlFor="ultima_fecha_compra">Última Fecha de Compra:</label>
                    <input
                        id="ultima_fecha_compra"
                        type="date" // Usamos el tipo 'date' para un selector de calendario
                        name="ultima_fecha_compra"
                        // Nota: Si el valor es null, forzamos un string vacío para el input date
                        value={formData.ultima_fecha_compra || ''} 
                        onChange={handleChange}
                    />
                </div>
                
                <button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Procesando...' : isEditMode ? 'Guardar Cambios' : 'Guardar Nueva Materia Prima'}
                </button>
                
                <button type="button" onClick={onClose} disabled={isSubmitting} style={{ marginLeft: '10px' }}>
                    Cancelar
                </button>

            </form>
        </div>
    );
};

export default MPForm;