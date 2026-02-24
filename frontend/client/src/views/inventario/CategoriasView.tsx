// src/views/inventario/CategoriasView.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { CategoriaService, Categoria } from '../../api/api'; // Importamos el servicio y la interfaz

const CategoriasView: React.FC = () => {
    // 1. Estados para la gestión de datos
    const [categorias, setCategorias] = useState<Categoria[]>([]);
    const [newCategoryName, setNewCategoryName] = useState<string>('');
    const [newCategoryDesc, setNewCategoryDesc] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    // 2. Función para cargar las categorías (Usada en useEffect y después de crear/eliminar)
    const loadCategorias = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            // Llama a la API protegida; el Token se adjunta automáticamente
            const response = await CategoriaService.getCategorias();
            setCategorias(response.data);
        } catch (err: any) {
            setError('Error al cargar las categorías. Verifique su conexión o permisos.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, []);

    // 3. Efecto para cargar los datos al inicio
    useEffect(() => {
        loadCategorias();
    }, [loadCategorias]);

    // 4. Función para crear una nueva categoría
    const handleCreateCategoria = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        if (!newCategoryName.trim()) {
            setError("El nombre de la categoría es obligatorio.");
            return;
        }

        try {
            const dataToCreate: Omit<Categoria, 'id'> = {
                nombre: newCategoryName.trim(),
                descripcion: newCategoryDesc.trim(),
            };
            
            // Envía POST a /api/v1/inventario/categorias/ (asigna empresa automáticamente)
            await CategoriaService.createCategoria(dataToCreate);
            
            // Recarga la lista y limpia el formulario
            setNewCategoryName('');
            setNewCategoryDesc('');
            loadCategorias();

        } catch (err: any) {
             // Maneja errores de validación de Django (ej. nombre duplicado)
            setError(err.response?.data?.nombre?.[0] || "Error al crear la categoría.");
        }
    }, [newCategoryName, newCategoryDesc, loadCategorias]);

    // 5. Función para eliminar una categoría
    const handleDeleteCategoria = useCallback(async (id: number) => {
        if (!window.confirm("¿Está seguro de que desea eliminar esta categoría?")) {
            return;
        }
        setError(null);
        try {
            // Envía DELETE a /api/v1/inventario/categorias/{id}/
            await CategoriaService.deleteCategoria(id);
            
            // Recarga la lista
            loadCategorias();

        } catch (err: any) {
            // Maneja errores de permiso de eliminación (ej. si no es Admin)
            setError(err.response?.data?.detail || "Error al eliminar la categoría.");
        }
    }, [loadCategorias]);


    return (
        <div className="container p-4">
            <h2 className="text-2xl font-bold mb-4">🏷️ Gestión de Categorías</h2>

            {error && <div className="alert alert-danger mb-4">{error}</div>}

            {/* Formulario de Creación */}
            <div className="card mb-6 p-4 border rounded shadow-sm">
                <h3 className="text-lg font-semibold mb-3">Crear Nueva Categoría</h3>
                <form onSubmit={handleCreateCategoria} className="space-y-3">
                    <input 
                        type="text" 
                        placeholder="Nombre (ej: Materias Primas)" 
                        value={newCategoryName} 
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        className="form-input w-full p-2 border rounded"
                        required
                    />
                    <textarea 
                        placeholder="Descripción (opcional)" 
                        value={newCategoryDesc} 
                        onChange={(e) => setNewCategoryDesc(e.target.value)}
                        className="form-input w-full p-2 border rounded"
                        rows={2}
                    />
                    <button type="submit" className="btn btn-primary bg-blue-500 text-white p-2 rounded hover:bg-blue-600">
                        Crear Categoría
                    </button>
                </form>
            </div>

            {/* Listado de Categorías */}
            <h3 className="text-xl font-bold mb-3">Categorías Existentes (Empresa Actual)</h3>
            {loading ? (
                <p>Cargando categorías...</p>
            ) : (
                <ul className="list-disc space-y-2 pl-5">
                    {categorias.length > 0 ? (
                        categorias.map((cat) => (
                            <li key={cat.id} className="flex justify-between items-center p-2 border-b">
                                <div>
                                    <p className="font-medium">{cat.nombre}</p>
                                    <p className="text-sm text-gray-500">{cat.descripcion}</p>
                                </div>
                                <button 
                                    onClick={() => handleDeleteCategoria(cat.id!)} 
                                    className="btn btn-sm bg-red-500 text-white p-1 rounded hover:bg-red-600"
                                >
                                    Eliminar
                                </button>
                            </li>
                        ))
                    ) : (
                        <p className="text-gray-600">No hay categorías definidas. Cree una.</p>
                    )}
                </ul>
            )}
        </div>
    );
};

export default CategoriasView;