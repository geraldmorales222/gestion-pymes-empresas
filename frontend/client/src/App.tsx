import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';

// Layouts
import DashboardLayout from './views/dashboard/DashboardLayout';

// Componentes de tus carpetas (Asegúrate de que los nombres coincidan)
import ProductoList from './views/inventario/ProductList';
import StockView from './views/inventario/StockView';
import ComprasDashboard from './views/compras/ComprasDashboard';
import ProveedoresView from './views/maestros/ProveedoresView';

const App: React.FC = () => {
  return (
    <HashRouter>
      <Routes>
        {/* Redirección inicial */}
        <Route path="/" element={<Navigate to="/dashboard/home" replace />} />

        {/* 🛑 RUTAS DEL DASHBOARD 🛑 */}
        <Route path="/dashboard" element={<DashboardLayout />}>
          
          {/* El index es lo que sale apenas entras a /dashboard */}
          <Route index element={<Navigate to="home" replace />} />
          
          <Route path="home" element={<div><h2>🏠 Resumen General</h2></div>} />
          
          {/* Inventario */}
          <Route path="productos" element={<ProductoList />} />
          <Route path="stock" element={<StockView />} />

          {/* 🛒 Compras (Esta es la que te daba 404) */}
          <Route path="compras" element={<ComprasDashboard />} />

          {/* Maestros y Configuración */}
          <Route path="proveedores" element={<ProveedoresView />} />
          <Route path="categorias" element={<div><h2>🏷️ Categorías</h2></div>} />
          <Route path="usuarios" element={<div><h2>👥 Usuarios</h2></div>} />
        </Route>

        {/* Manejo de error 404 global */}
        <Route path="*" element={<div style={{ padding: '50px' }}><h2>404 - Página no encontrada</h2></div>} />
      </Routes>
    </HashRouter>
  );
}

export default App;