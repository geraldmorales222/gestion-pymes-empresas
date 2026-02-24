// src/views/inventario/ProductFormContainer.tsx

import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ProductForm from './ProductForm'; // <-- Usamos el nombre correcto ProductForm

const ProductFormContainer: React.FC = () => { // <-- Renombramos el componente
    // Codigo comentado para saber que hace
    // Inicializa useNavigate para la navegación
    const navigate = useNavigate();
    // Codigo comentado para saber que hace
    // Captura el ID si estamos en /editar/:id
    const { id } = useParams<{ id: string }>(); 
    // Codigo comentado para saber que hace
    // Convierte el ID a número o lo deja en null
    const itemId = id ? parseInt(id) : null;

    // Codigo comentado para saber que hace
    // Función que se llama al guardar con éxito (Crear o Editar)
    const handleSuccess = () => {
        // Codigo comentado para saber que hace
        // Navega de vuelta a la lista de inventario después de la acción
        navigate('/dashboard/inventario'); 
    };

    // Codigo comentado para saber que hace
    // Función que se llama al hacer clic en Cancelar
    const handleClose = () => {
        // Codigo comentado para saber que hace
        // Simplemente navega de vuelta a la lista
        navigate('/dashboard/inventario');
    };

    // NOTA: El componente ProductForm debe manejar la lógica de carga de datos
    // si itemId tiene un valor (modo edición/ajuste).
    
    return (
        <div className="p-4">
            <ProductForm // <-- Usamos el nuevo nombre del formulario
                onSuccessfulSubmit={handleSuccess} 
                onClose={handleClose} 
                // Codigo comentado para saber que hace
                // Pasamos un objeto simulado con el ID necesario para que ProductForm lo use
                // para buscar los datos completos del producto/item
                initialData={itemId ? { id: itemId } as any : null} 
            />
        </div>
    );
};

export default ProductFormContainer; // <-- Exportamos con el nuevo nombre