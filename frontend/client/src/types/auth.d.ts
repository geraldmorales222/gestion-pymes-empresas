// src/types/materiaprima.d.ts

/**
 * Define la estructura exacta que esperamos que tenga la Materia Prima
 */
export interface MateriaPrima {
    id?: number; 
    nombre: string;
    unidad_medida: string;
    stock_actual: number;
    stock_minimo: number;
    costo_unitario: number; // CAMBIO DE NOMBRE: Costo Unitario
    valor_total?: number; // Campo calculado opcional
    nombre_proveedor?: string;
    ultima_fecha_compra?: string;
}

/**
 * Define la estructura para el cálculo de inversión total
 */
export interface InversionTotal {
    inversion_total: number;
}

/**
 * Define la estructura esperada para el nuevo recurso Categoria
 */
export interface Categoria {
    id?: number;
    nombre: string;
    descripcion: string;
    // La empresa se asigna automáticamente en el backend
}