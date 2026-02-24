// src/modules/MateriaPrima/TestConnection.tsx

import React, { useState, useEffect } from 'react';
// Importamos la interfaz (el tipo) y el servicio.
import { MateriaPrimaService, MateriaPrima } from '../../api/api'; 

const TestConnection: React.FC = () => {
  // El estado ahora está tipado: data puede ser un array de MateriaPrima o nulo.
  const [data, setData] = useState<MateriaPrima[] | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchMateriasPrimas = async () => {
      try {
        // Hacemos la llamada, Axios sabe que espera MateriaPrima[].
        const response = await MateriaPrimaService.getMateriasPrimas();
        
        // El tipo de response.data es MateriaPrima[], gracias a la tipificación en api.ts.
        setData(response.data); 
        console.log("Datos de Django recibidos:", response.data);
      } catch (error) {
        console.error("Error al conectar con la API de Django:", error);
      } finally {
        setLoading(false); 
      }
    };

    fetchMateriasPrimas();
  }, []); 

  if (loading) return <p>Cargando datos del Backend...</p>;

  // Renderizamos los datos
  return (
    <div>
      <h3>✅ Conexión Exitosa con Django (TypeScript)</h3>
      <h4>Datos de Materias Primas recibidos ({data?.length} elementos):</h4>
      <pre>{JSON.stringify(data, null, 2)}</pre>
      {/* Usamos data?.length para evitar un error si data es nulo. */}
    </div>
  );
}

export default TestConnection;