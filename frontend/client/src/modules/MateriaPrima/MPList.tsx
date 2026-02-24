// src/modules/MateriaPrima/MPList.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { MateriaPrimaService, MateriaPrima } from '../../api/api';
import MPForm from './MPForm';

// ----------------------------------------------------
// 🛑 NUEVA FUNCIÓN: FORMATO DE MONEDA CHILENA (CLP)
// ----------------------------------------------------
/**
 * Formatea un número al estilo de moneda chilena (punto como separador de miles)
 * * @param value El número a formatear (costo, valor total, inversión total).
 * @param minimumFractionDigits Mínimo de decimales (usaremos 0 para el stock, 2 para costos).
 */
const formatCLP = (value: number, minimumFractionDigits: number = 0): string => {
    // Si el valor es null/indefinido o cero, regresamos "0" o el formato con decimales.
    if (value === null || value === undefined) {
        value = 0;
    }

    // Usamos Intl.NumberFormat para reglas de formato chilenas (locale 'es-CL')
    const formatter = new Intl.NumberFormat('es-CL', {
        minimumFractionDigits: minimumFractionDigits,
        maximumFractionDigits: 2, // Máximo 2 decimales
        useGrouping: true // Usa punto como separador de miles
    });
    
    return formatter.format(value);
};


// Componente principal de listado y gestión
const MPList: React.FC = () => {
    // ----------------------------------------------------
    // ESTADOS
    // ----------------------------------------------------
    const [materiasPrimas, setMateriasPrimas] = useState<MateriaPrima[]>([]);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [showForm, setShowForm] = useState<boolean>(false);
    const [selectedMP, setSelectedMP] = useState<MateriaPrima | null>(null);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [totalInversion, setTotalInversion] = useState<number>(0); 
    
    // ----------------------------------------------------
    // MANEJO DE FORMS Y CIERRE
    // ----------------------------------------------------

    const handleCloseForm = () => {
        setShowForm(false);
        setSelectedMP(null);
    };
    
    const handleEditClick = (mp: MateriaPrima) => {
        setSelectedMP(mp); 
        setShowForm(true); 
    };

    const handleSuccessfulSubmit = () => {
        handleCloseForm(); 
        fetchData(); 
    };

    // ----------------------------------------------------
    // LÓGICA DEL API (CARGA)
    // ----------------------------------------------------

    // 1. Obtener la Inversión Total (Llama al endpoint de Django)
    const fetchTotalInversion = useCallback(async () => {
        try {
            const response = await MateriaPrimaService.getInversionTotal();
            setTotalInversion(parseFloat(String(response.data.inversion_total)) || 0);
        } catch (err) {
            console.error("Error al obtener la inversión total:", err);
            setTotalInversion(0);
        }
    }, []);


    // 2. Obtener la Lista de Materias Primas
    const fetchMateriasPrimas = useCallback(async () => {
        setStatusMessage(null);
        try {
            const fullResponse = await MateriaPrimaService.getMateriasPrimas();
            
            const cleanedData: MateriaPrima[] = fullResponse.data.map(mp => ({
                ...mp,
                // Limpieza de datos
                stock_actual: parseFloat(String(mp.stock_actual)) || 0,
                stock_minimo: parseFloat(String(mp.stock_minimo)) || 0,
                costo_unitario: parseFloat(String(mp.costo_unitario || 0)) || 0,
                valor_total: parseFloat(String(mp.valor_total || 0)) || 0, 
            }));

            // Ordenación de respaldo
            const sortedData = cleanedData.sort((a, b) => (a.id || 0) - (b.id || 0));
            setMateriasPrimas(sortedData);

        } catch (error) {
            console.error("Error al cargar las materias primas:", error);
            setStatusMessage("🛑 Error al cargar la lista. Verifique la conexión con el servidor.");
        }
    }, []);

    // 3. Función maestra que combina ambas cargas
    const fetchData = useCallback(async () => {
        setIsLoading(true);
        await Promise.all([
            fetchMateriasPrimas(),
            fetchTotalInversion()
        ]);
        setIsLoading(false);
    }, [fetchMateriasPrimas, fetchTotalInversion]);


    // Efecto al montar el componente
    useEffect(() => {
        fetchData();
    }, [fetchData]);


    // ----------------------------------------------------
    // RENDERIZADO PRINCIPAL
    // ----------------------------------------------------

    return (
        <div className="mp-list-container">
            <h2>Inventario Actual ({materiasPrimas.length} items)</h2>

            {/* 🛑 MOSTRAR LA INVERSIÓN TOTAL (APLICANDO FORMATO) */}
            <div style={{ padding: '10px', margin: '15px 0', border: '2px solid #007bff', backgroundColor: '#e9f7ff', fontWeight: 'bold', color: '#01090eff' }}>
                {/* Usamos formatCLP sin decimales para el total (CLP no usa decimales en el total si son cero) */}
                <h3>💰 Inversión Total en Materia Prima: ${formatCLP(totalInversion)}</h3> 
            </div>

            {statusMessage && <div className={`message ${statusMessage.startsWith('✅') ? 'success' : 'error'}`}>{statusMessage}</div>}

            <button 
                onClick={() => {
                    setSelectedMP(null); 
                    setShowForm(!showForm); 
                }}
            >
                {showForm ? 'Ocultar Formulario' : '+ Registrar Nueva Materia Prima'}
            </button>

            {/* Formulario de Creación/Edición */}
            {showForm && (
                <div style={{ margin: '20px 0', padding: '15px', border: '1px solid #007bff' }}>
                    <MPForm 
                        onSuccessfulSubmit={handleSuccessfulSubmit} 
                        onClose={handleCloseForm} 
                        initialData={selectedMP}
                    />
                </div>
            )}


            {/* La tabla se muestra siempre debajo del formulario o del botón */}
            {isLoading ? (
                <p>Cargando inventario...</p>
            ) : (
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Nombre</th>
                            <th>Proveedor</th>
                            <th>Última Compra</th>
                            <th>Unidad</th>
                            <th>Stock Actual</th> 
                            <th>Stock Mínimo de Alerta</th>
                            <th>Costo Unitario ($)</th>
                            <th>Valor Total ($)</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {materiasPrimas.map((mp) => (
                            <tr key={mp.id}>
                                <td>{mp.id}</td>{/* ID */}
                                <td>{mp.nombre}</td>{/* Nombre */}
                                <td>{mp.nombre_proveedor || 'N/A'}</td>{/* Proveedor */}
                                <td>{mp.ultima_fecha_compra || 'N/A'}</td>{/* Fecha Compra */}
                                <td>{mp.unidad_medida}</td>{/* Unidad */}
                                <td>{mp.stock_actual.toFixed(0)}</td>{/* Stock Actual */}
                                <td>{mp.stock_minimo.toFixed(0)}</td>{/* Stock Mínimo */}
                                <td>${formatCLP(mp.costo_unitario, 0)}</td>{/* Costo Unitario */}
                                <td>${formatCLP(mp.valor_total || 0, 0)}</td>{/* Valor Total */}
                                <td>
                                    <button onClick={() => handleEditClick(mp)}>Editar</button>
                                </td>
                            </tr> // Asegúrate de que no haya espacios extras antes de este cierre
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default MPList;