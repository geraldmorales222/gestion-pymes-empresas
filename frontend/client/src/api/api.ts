// src/api/api.ts (Interfaces y Servicios principales para Sistema de Gestión PYMES)

import axios from "axios";
import { getToken, logout } from '../utils/auth'; 

// ----------------------------------------------------
// 1. Definición de Tipos (Interface)
// ----------------------------------------------------
export interface PaginatedResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[]; // El arreglo de Productos estará aquí
}

export interface Categoria {
    id?: number;
    nombre: string;
    descripcion: string;
}

export interface Proveedor {
    id?: number;
    nombre: string;
    rut?: string;
    email?: string;
    telefono?: string;
    direccion?: string;
    rubro?: string; // Categoría de producto que provee
    estado: 'activo' | 'inactivo' | 'suspendido';
    motivo_estado?: string | null;
}

// 🛑 INTERFAZ DE BODEGA 🛑
export interface Bodega {
    id?: number;
    nombre: string;
    descripcion?: string;
}

// 🛑 INTERFAZ CENTRAL: PRODUCTO (Antes Materia Prima - Consolidado) 🛑
export interface Producto { // <-- RENOMBRAMOS MateriaPrima a Producto
    id?: number; 
    nombre: string;
    
    // Codigo comentado para saber que hace
    // Nuevo campo para identificación única
    codigo_barra?: string | null; 
    
    // Codigo comentado para saber que hace
    // Nuevo campo para tipo de ítem
    tipo?: 'insumo' | 'producto' | 'activo_fijo' | null; 
    
    unidad_medida: string;
    
    // --- STOCKS Y ESTADO ---
    stock_actual: number;
    stock_minimo: number;
    estado_activo: boolean; 
    motivo_desactivacion?: string | null;
    
    // Codigo comentado para saber que hace
    // Campo actualizado a DateTime en el backend
    ultima_actualizacion?: string | null; 

    // --- CLAVES ESPECÍFICAS DE VALOR ---
    costo_unitario: number; // Costo Neto
    
    // Codigo comentado para saber que hace
    // Nuevo campo para el precio de venta
    precio_referencial?: number; 
    
    // Campos legados (pueden ser opcionales si el backend aún los devuelve)
    ultimo_precio_compra?: number; 
    ultima_fecha_compra?: string | null;
    
    // --- FKs y Lectura ---
    categoria: number | null; 
    categoria_nombre?: string | null; 
    
    proveedor_principal?: number | null; 
    proveedor_nombre?: string | null; 
    
    valor_total?: number; // Campo calculado (Costo * Stock)
    
    bodega?: number | null; 
    bodega_nombre?: string | null;
}

// 🛑 INTERFAZ FUTURA: PRODUCTO TERMINADO (PT) - Mantenida para tipos futuros 🛑
export interface ProductoTerminado {
    id?: number;
    nombre: string;
    unidad_medida: string;
    stock_actual: number;
    stock_minimo: number;
    estado_activo: boolean;
    
    // Campos específicos de PT
    costo_estimado: number; 
    precio_venta: number; 
    codigo_barras?: string | null; 
    
    bodega: number | null; 
    bodega_nombre?: string | null;
    
    valor_total?: number; 
}


// 🛑 INTERFACES MÓDULO DE COMPRAS (OC) 🛑
export interface LineaDeCompra {
    id?: number;
    item: number; // ItemInventario ID
    item_nombre: string;
    item_unidad: string;
    cantidad_solicitada: number;
    costo_unitario_oc: number;
    cantidad_recibida: number; // Para el proceso de Recepción
    subtotal_linea: number; // Campo calculado
}

export interface OrdenDeCompra {
    id?: number;
    numero_oc: string;
    proveedor: number;
    proveedor_nombre: string; // Lectura
    fecha_emision: string; // YYYY-MM-DD
    fecha_entrega_estimada: string | null;
    estado: 'pendiente' | 'enviada' | 'recibida_parcial' | 'recibida_total' | 'cancelada';
    observaciones?: string | null;
    lineas: LineaDeCompra[]; 
}

// --- Interfaces Auxiliares ---
export interface InversionTotal {
    inversion_total_mp: string; 
}

// Interfaces de Autenticación
export interface LoginFormState {
    email_empresa: string;
    password_empresa: string;
    username: string;
    password: string;
}
export interface EmpresaLoginResponse {
    empresa_id: number;
    empresa_nombre: string;
    mensaje: string;
}
export interface UserLoginResponse {
    user_id: number;
    nombre_usuario: string; 
    rol: string; 
    empresa_id: number;
    empresa_nombre: string;
    mensaje?: string;
}


// ----------------------------------------------------
// 2. Configuración de Cliente y Interceptores
// ----------------------------------------------------

const API_URL = '/api/v1'; 

const api = axios.create({
    baseURL: API_URL, 
    headers: {
        'Content-Type': 'application/json',
    },
});

// 🛑 INTERCEPTOR DE SOLICITUDES: Adjunta el Token
api.interceptors.request.use((config: any) => {
    const token = getToken();
    
    if (token && config.headers) {
        config.headers.Authorization = `Token ${token}`;
    }
    
    return config;
}, (error: any) => { 
    return Promise.reject(error);
});

// 🛑 INTERCEPTOR DE RESPUESTAS: Maneja errores 401
api.interceptors.response.use(
    (response: any) => response, 
    (error: any) => {
        if (error.response && error.response.status === 401) {
            logout();
        }
        return Promise.reject(error);
    }
);

// ----------------------------------------------------------------------------------
// 3. Funciones de Servicio (Usando la instancia 'api' protegida)
// ----------------------------------------------------------------------------------

export default api; 

// 🛑 SERVICIO PARA LA GESTIÓN DE PRODUCTO (RENOMBRADO DE MateriaPrimaService) 🛑
export const MateriaPrimaService = { // Mantenemos el nombre de exportación por retrocompatibilidad
    // Codigo comentado para saber que hace
    // RUTA CORREGIDA: Apunta al ViewSet ProductoViewSet en /inventario/items/
    _API_BASE: '/inventario/items/', 
    
    // --- Métodos renombrados para usar 'Producto' ---
    
    getProductos: () => { // <--- getMateriasPrimas -> getProductos
        // Codigo comentado para saber que hace
        // Obtiene la lista de todos los productos de la empresa
        return api.get<Producto[]>(MateriaPrimaService._API_BASE); 
    },
    
    createProducto: (data: Omit<Producto, 'id' | 'valor_total' | 'categoria_nombre' | 'proveedor_nombre' | 'bodega_nombre' | 'ultima_actualizacion'>) => {
        // Codigo comentado para saber que hace
        // Crea un nuevo producto
        return api.post<Producto>(MateriaPrimaService._API_BASE, data);
    },
    
    updateProducto: (id: number, data: Producto) => {
        // Codigo comentado para saber que hace
        // Actualiza un producto existente
        return api.put<Producto>(`${MateriaPrimaService._API_BASE}${id}/`, data);
    },
    
    deleteProducto: (id: number) => {
        // Codigo comentado para saber que hace
        // Elimina un producto (solo si está inactivo)
        return api.delete<void>(`${MateriaPrimaService._API_BASE}${id}/`);
    },
    
    getInversionTotal: () => {
        // Codigo comentado para saber que hace
        // Llama a la acción personalizada de inversión total
        return api.get<InversionTotal>(`${MateriaPrimaService._API_BASE}inversion-total/`);
    },
}; 

// Servicios para la gestión de Categorías
export const CategoriaService = {
    getCategorias: () => {
        return api.get<Categoria[]>('/inventario/categorias/'); 
    },
    createCategoria: (data: Omit<Categoria, 'id'>) => {
        return api.post<Categoria>('/inventario/categorias/', data);
    },
    deleteCategoria: (id: number) => {
        return api.delete<void>(`/inventario/categorias/${id}/`);
    },
};

// Servicios para la gestión de Proveedores
export const ProveedorService = {
    getProveedores: () => {
        return api.get<Proveedor[]>('/maestros/proveedores/'); 
    },
    createProveedor: (data: Omit<Proveedor, 'id'>) => {
        return api.post<Proveedor>('/maestros/proveedores/', data);
    },
    updateProveedor: (id: number, data: Proveedor) => {
        return api.put<Proveedor>(`/maestros/proveedores/${id}/`, data);
    },
    deleteProveedor: (id: number) => {
        return api.delete<void>(`/maestros/proveedores/${id}/`);
    },
};

// 🛑 SERVICIOS PARA LA GESTIÓN DE BODEGAS 🛑
export const BodegaService = {
    getBodegas: () => {
        return api.get<Bodega[]>('/maestros/bodegas/');
    },
    createBodega: (data: Omit<Bodega, 'id'>) => {
        return api.post<Bodega>('/maestros/bodegas/', data);
    },
};


// 🛑 SERVICIOS PARA LA GESTIÓN DE ÓRDENES DE COMPRA (OC) 🛑
export const OrdenDeCompraService = {
    getOrdenes: () => {
        return api.get<OrdenDeCompra[]>('/compras/ordenes/');
    },
    createOrden: (data: Omit<OrdenDeCompra, 'id' | 'numero_oc' | 'estado' | 'proveedor_nombre'>) => {
        return api.post<OrdenDeCompra>('/compras/ordenes/', data);
    },
    getOrdenDetail: (id: number) => {
        return api.get<OrdenDeCompra>(`/compras/ordenes/${id}/`);
    },
    cancelarOrden: (id: number) => {
        return api.patch<OrdenDeCompra>(`/compras/ordenes/${id}/`, { estado: 'cancelada' });
    }
};

export interface Cliente {
    id?: number;
    nombre: string;
    rut: string;
    telefono?: string;
    email: string;
    direccion: string;
    activo: boolean;
    empresa_nombre?: string;
}

// Y su servicio correspondiente
export const ClienteService = {
    _API_BASE: '/clientes/',
    getClientes: (page = 1, search = '') => {
        return api.get<PaginatedResponse<Cliente>>(`${ClienteService._API_BASE}?page=${page}&search=${search}`);
    },
    createCliente: (data: Omit<Cliente, 'id' | 'activo'>) => {
        return api.post<Cliente>(ClienteService._API_BASE, data);
    }
};