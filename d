// src/views/inventario/ProductList.tsx (Lista Consolidada de Productos y Stock)

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios'; 
import api from '../../api/api'; 
// 🛑 NOTA: Eliminamos 'import { AxiosResponse } from 'axios';'
// Si estás usando debounce, asegúrate de importarlo aquí
// import debounce from 'lodash.debounce'; 

import { 
    MateriaPrimaService as ProductoService, 
    Producto, 
    CategoriaService, 
    Categoria,
    PaginatedResponse 
} from '../../api/api'; 
import ProductForm from './ProductForm'; 

// ----------------------------------------------------
// FUNCIÓN AUXILIAR: FORMATO DE MONEDA CHILENA (CLP)
// ----------------------------------------------------
const formatCLP = (value: number | string, minimumFractionDigits: number = 0): string => {
    let numericValue = typeof value === 'string' ? parseFloat(value) : value;
    
    if (numericValue === null || numericValue === undefined || isNaN(numericValue)) { 
        numericValue = 0;
    }
    const formatter = new Intl.NumberFormat('es-CL', {
        minimumFractionDigits: minimumFractionDigits,
        maximumFractionDigits: 2, 
        useGrouping: true 
    });
    return formatter.format(numericValue);
};

// ----------------------------------------------------
// FUNCIÓN AUXILIAR: Formato de Fecha
// ----------------------------------------------------
const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return 'N/A';
    try {
        return dateString.split('T')[0]; 
    } catch {
        return dateString;
    }
};


// Componente principal de listado y gestión
const ProductList: React.FC = () => {
    // ----------------------------------------------------
    // ESTADOS
    // ----------------------------------------------------
    const [productos, setProductos] = useState<Producto[]>([]); 
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [showForm, setShowForm] = useState<boolean>(false);
    const [selectedProduct, setSelectedProduct] = useState<Producto | null>(null); 
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [totalInversion, setTotalInversion] = useState<number>(0); 
    
    // Estados para el modal de motivo
    const [showReasonModal, setShowReasonModal] = useState<boolean>(false);
    const [reasonText, setReasonText] = useState<string>('');
    
    // 🛑 ESTADOS PARA BÚSQUEDA Y FILTRO 🛑
    const [searchTerm, setSearchTerm] = useState<string>('');
    const [filterType, setFilterType] = useState<'all' | 'insumo' | 'producto' | 'activo_fijo'>('all');
    
    // ----------------------------------------------------
    // MANEJO DE MODAL Y ACCIONES
    // ----------------------------------------------------
    
    const handleViewReason = (reason: string | null | undefined) => {
        if (reason) {
            setReasonText(reason);
            setShowReasonModal(true);
        }
    };

    const handleCloseForm = () => {
        setShowForm(false);
        setSelectedProduct(null); 
    };
    
    const handleEditClick = (product: Producto) => {
        setSelectedProduct(product); 
        setShowForm(true); 
    };

    const handleSuccessfulSubmit = () => {
        handleCloseForm(); 
        fetchData(); 
    };
    
    const handleDeleteClick = async (productId: number | undefined) => {
        if (!productId) return;
        const item = productos.find(p => p.id === productId);
        if (item && item.estado_activo) {
            alert("No se puede eliminar un ítem activo. Primero desactívelo en el formulario de edición.");
            return;
        }

        if (!window.confirm("¿Está seguro de que desea eliminar este Producto?")) return;

        try {
            // 🛑 CORRECCIÓN CLAVE: Usar api.delete con la ruta corregida: /productos/{id}/ 🛑
            const API_ENDPOINT = '/productos/';
            const deleteUrl = `${API_ENDPOINT}${productId}/`;

            await api.delete(deleteUrl); // Reemplaza la llamada a ProductoService.deleteProducto
            
            setStatusMessage(`✅ Ítem ID ${productId} eliminado con éxito.`);
            fetchData();
        } catch (err: any) {
            const detail = err.response?.data?.detail || "🛑 Error al eliminar. Verifique permisos o autenticación.";
            setStatusMessage(detail); 
        }
    };
    
    // 🛑 handleActivateDeactivate ELIMINADO 🛑

    // ----------------------------------------------------
    // LÓGICA DEL API (CARGA CON FILTROS)
    // ----------------------------------------------------

    const fetchTotalInversion = useCallback(async () => {
        interface InversionMPResponse {
            inversion_total_mp: string;
        }

        try {
            // Usamos la ruta corregida para la acción custom: /productos/inversion-total/
            const apiUrlBase = '/productos/'; 
            const response = await api.get<InversionMPResponse>(`${apiUrlBase}inversion-total/`);
            const total = parseFloat(response.data.inversion_total_mp) || 0; 
            
            setTotalInversion(total);
            
        } catch (err: any) {
             if (err.response && err.response.status === 401) { 
                 console.error("Error 401 al cargar inversión: Token inválido. (Se espera si la sesión ha expirado)");
             } else {
                 console.error("Error al cargar inversión total:", err);
             }
             setTotalInversion(0);
        }
    }, []);

    
    const fetchProductos = useCallback(async () => {
    setStatusMessage(null);
    try {
        // Usamos la URL base corregida: /productos/
        let url = '/productos/';
        const params = new URLSearchParams();

        if (searchTerm) {
            params.append('search', searchTerm);
        }

        if (filterType !== 'all') {
            params.append('tipo', filterType);
        }

        if (params.toString()) {
            url = `${url}?${params.toString()}`;
        }

        const fullResponse: any = await api.get<PaginatedResponse<Producto>>(url); 
        
        let rawData: Producto[];

        // MANEJO DE RESPUESTA PLANA O PAGINADA
        if (fullResponse.data && 'results' in fullResponse.data && Array.isArray(fullResponse.data.results)) {
            rawData = fullResponse.data.results;
        } else if (fullResponse.data && Array.isArray(fullResponse.data)) {
            rawData = fullResponse.data as Producto[];
        } else {
            console.error("Respuesta de productos inválida:", fullResponse.data);
            throw new Error("Formato de respuesta del servidor es incorrecto.");
        }


        const cleanedData: Producto[] = rawData
            .map(product => ({
                ...product,
                stock_actual: parseFloat(String(product.stock_actual)) || 0,
                stock_minimo: parseFloat(String(product.stock_minimo)) || 0,
                costo_unitario: parseFloat(String(product.costo_unitario || 0)) || 0,
                precio_referencial: parseFloat(String((product as any).precio_referencial || 0)) || 0,
                valor_total: parseFloat(String(product.valor_total || 0)) || 0,
            }));
        
        const sortedData = cleanedData.sort((a, b) => (a.id || 0) - (b.id || 0));
        setProductos(sortedData); 

        } catch (error: any) {
            const detail = error.response?.data?.detail || "Verifique la conexión con el servidor o inicie sesión.";
            setStatusMessage(`🛑 Error al cargar la lista: ${detail}`);
        }
    }, [searchTerm, filterType]); // <-- Dependencias de búsqueda/filtro

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        // NOTA: Si usas debounce, llama a loadProveedores aquí. Si no, usa Promise.all
        await Promise.all([
            fetchProductos(), 
            fetchTotalInversion() 
        ]);
        setIsLoading(false);
    }, [fetchProductos, fetchTotalInversion]);


    useEffect(() => {
        fetchData();
    }, [fetchData]);


    // ----------------------------------------------------
    // FUNCIÓN AUXILIAR PARA DETERMINAR ESTADO Y COLOR
    // ----------------------------------------------------
    const getItemStatus = (item: Producto) => {
        const isBajoStock = item.stock_actual < item.stock_minimo;
        
        if (!item.estado_activo) {
            return { text: 'INACTIVO', color: 'red', rowColor: '#fff0f0' }; 
        }
        if (isBajoStock) {
            return { text: 'BAJO STOCK', color: 'red', rowColor: '#ffe0e0' };
        }
        
        return { text: 'ACTIVO', color: 'green', rowColor: 'white' };
    };

    // ----------------------------------------------------
    // RENDERIZADO PRINCIPAL
    // ----------------------------------------------------

    return (
        <div className="product-list-container">
            <h2>📦 Inventario Maestro ({productos.length} items)</h2>

            {/* Inversión Total (Costo) */}
            <div style={{ padding: '10px', margin: '15px 0', border: '2px solid #007bff', backgroundColor: '#e9f7ff', fontWeight: 'bold', color: '#01090eff' }}>
                <h3>💰 Valor de Inventario (Costo): ${formatCLP(totalInversion)}</h3> 
            </div>

            {statusMessage && <div className={`message ${statusMessage.startsWith('✅') ? 'success' : 'error'}`} style={{padding: '10px', marginBottom: '15px'}}>{statusMessage}</div>}
            
            {/* 🛑 CONTROLES DE BÚSQUEDA Y FILTRO 🛑 */}
            <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', alignItems: 'center' }}>
                
                {/* 1. Botón de Creación */}
                <button 
                    onClick={() => {
                        setSelectedProduct(null); 
                        setShowForm(!showForm); 
                    }}
                >
                    {showForm ? 'Ocultar Formulario' : '+ Registrar Nuevo Producto/Insumo'}
                </button>

                {/* 2. Búsqueda */}
                <input
                    type="text"
                    placeholder="Buscar por Nombre o Código..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    style={{ padding: '8px', flexGrow: 1, border: '1px solid #ccc' }}
                />

                {/* 3. Filtro por Tipo */}
                <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value as 'all' | 'insumo' | 'producto' | 'activo_fijo')}
                    style={{ padding: '8px', border: '1px solid #ccc' }}
                >
                    <option value="all">Mostrar Todos</option>
                    <option value="producto">Producto Terminado/Venta</option>
                    <option value="insumo">Insumo/Materia Prima</option>
                    <option value="activo_fijo">Activo Fijo</option>
                </select>
                
                {/* 4. Botón de Recarga */}
                <button onClick={fetchData} disabled={isLoading}>
                    🔄 Recargar
                </button>

            </div>


            {/* Formulario de Creación/Edición */}
            {showForm && (
                <div style={{ margin: '20px 0', padding: '15px', border: '1px solid #007bff' }}>
                    <ProductForm
                        onSuccessfulSubmit={handleSuccessfulSubmit} 
                        onClose={handleCloseForm} 
                        initialData={selectedProduct}
                    />
                </div>
            )}


            {/* La tabla se muestra siempre */}
            {isLoading ? (
                <p>Cargando inventario...</p>
            ) : (
                <div style={{ overflowX: 'auto', marginTop: '20px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ backgroundColor: '#f0f0f0' }}>
                                <th>Estado</th>
                                <th>Nombre Producto</th>
                                <th>Categoría</th> 
                                <th>Tipo</th>
                                <th>Unidad de Medida</th>
                                <th>Precio Ref. ($)</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {productos.length === 0 ? (
                                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '20px' }}>No hay ítems registrados que coincidan con los filtros.</td></tr>
                            ) : (
                                productos.map((product) => {
                                    const status = getItemStatus(product); 

                                    return (
                                        <tr key={product.id} style={{ 
                                            borderBottom: '1px solid #eee',
                                            backgroundColor: status.rowColor 
                                        }}>
                                            {/* CELDA DE ESTADO */}
                                            <td style={{ color: status.color, fontWeight: 'bold' }}>
                                                {status.text === 'INACTIVO' && product.motivo_desactivacion ? (
                                                    <button 
                                                        onClick={() => handleViewReason(product.motivo_desactivacion)}
                                                        title="Ver motivo de desactivación"
                                                        style={{ 
                                                            color: status.color, 
                                                            fontWeight: 'bold',
                                                            border: 'none', 
                                                            background: 'transparent',
                                                            textDecoration: 'underline', 
                                                            cursor: 'pointer',
                                                            padding: 0
                                                        }}
                                                    >
                                                        {status.text}
                                                    </button>
                                                ) : (
                                                    status.text
                                                )}
                                            </td>
                                            
                                            {/* Nombre Producto */}
                                            <td><strong>{product.nombre}</strong></td>
                                            
                                            {/* Categoría */}
                                            <td>{product.categoria_nombre || 'N/A'}</td> 
                                            
                                            {/* Tipo */}
                                            <td>{(product as any).tipo}</td>

                                            {/* Unidad de Medida */}
                                            <td>{product.unidad_medida}</td>
                                            
                                            {/* Precio Referencial (Venta) */}
                                            <td>${formatCLP((product as any).precio_referencial || 0, 0)}</td> 
                                            
                                            <td style={{ whiteSpace: 'nowrap' }}>
                                                <button onClick={() => handleEditClick(product)}>Editar</button>
                                                <button onClick={() => handleDeleteClick(product.id)} style={{marginLeft: '10px', color: 'red'}} disabled={product.estado_activo}>Eliminar</button>
                                                
                                                {/* 🛑 BOTÓN AJUSTAR STOCK/ESTADO ELIMINADO 🛑 */}
                                            </td>
                                        </tr> 
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            )}
            
            {/* 🛑 COMPONENTE MODAL PARA MOSTRAR EL MOTIVO DE DESACTIVACIÓN 🛑 */}
            {showReasonModal && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
                    backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 
                }}>
                    <div style={{ 
                        backgroundColor: 'white', padding: '25px', borderRadius: '8px', 
                        maxWidth: '400px', width: '90%', boxShadow: '0 4px 8px rgba(0,0,0,0.1)' 
                    }}>
                        <h4 style={{ borderBottom: '1px solid #ccc', paddingBottom: '10px', marginBottom: '15px' }}>Motivo de Ítem Inactivo</h4>
                        <p style={{ whiteSpace: 'pre-wrap' }}>{reasonText}</p>
                        <button 
                            onClick={() => setShowReasonModal(false)} 
                            style={{ 
                                marginTop: '20px', 
                                padding: '8px 15px', 
                                backgroundColor: '#007bff', 
                                color: 'white', 
                                border: 'none', 
                                borderRadius: '4px',
                                cursor: 'pointer'
                            }}
                        >
                            Cerrar
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProductList;