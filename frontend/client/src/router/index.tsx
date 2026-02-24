// src/router/index.tsx
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import PrivateRoute from './PrivateRoute'; 
import Login from '../views/auth/Login'; 
import DashboardLayout from '../views/dashboard/DashboardLayout'; 
import CategoriasView from '../views/inventario/CategoriasView'; 
import ProductList from '../views/inventario/ProductList'; 
import StockView from '../views/inventario/StockView'; 
import ComprasDashboard from '../views/compras/ComprasDashboard';
import ProductFormContainer from '../views/inventario/MPFormContainer'; 
import ProveedoresView from '../views/maestros/ProveedoresView';
import ClientesDashboard from '../views/clientes/ClientesDashboard';
import VentasDashboard from '../views/ventas/VentasDashboard';
import ReportesDashboard from '../views/reportes/ReportesDashboard';
import HomeDashboard from '../views/home/HomeDashboard'; // 🏠 Importamos el nuevo Resumen General

const AppRouter: React.FC = () => {
    return (
        <BrowserRouter>
            <Routes>
                {/* 🔓 RUTAS PÚBLICAS */}
                <Route path="/login" element={<Login />} />
                <Route path="/" element={<Navigate to="/login" replace />} />

                {/* 🔒 RUTAS PRIVADAS */}
                <Route element={<PrivateRoute requiredRole="any" />}>
                    <Route path="/dashboard" element={<DashboardLayout />}> 
                        <Route path="" element={<Navigate to="home" replace />} />
                        
                        {/* 🏠 EL RESUMEN GENERAL (DASHBOARD TIPO IMAGEN 2) */}
                        <Route path="home" element={<HomeDashboard />} />

                        {/* 📁 INVENTARIO */}
                        <Route path="productos" element={<ProductList />} /> 
                        <Route path="stock" element={<StockView />} /> 
                        <Route path="productos/crear" element={<ProductFormContainer />} /> 
                        <Route path="productos/editar/:id" element={<ProductFormContainer />} />

                        {/* 💰 COMERCIAL */}
                        <Route path="compras" element={<ComprasDashboard />} />
                        <Route path="ventas" element={<VentasDashboard />} />

                        {/* 👥 MAESTROS */}
                        <Route path="proveedores" element={<ProveedoresView />} />
                        <Route path="clientes" element={<ClientesDashboard />} />

                        {/* 📊 ANALÍTICA DETALLADA (IMAGEN 1) */}
                        <Route path="reportes" element={<ReportesDashboard />} />

                        {/* ⚙️ ADMINISTRACIÓN */}
                        <Route element={<PrivateRoute requiredRole="admin" />}>
                            <Route path="categorias" element={<CategoriasView />} /> 
                            <Route path="usuarios" element={<div>Gestión de Usuarios</div>} /> 
                        </Route>
                    </Route>
                </Route>
                
                <Route path="*" element={<div className="p-20 text-center font-black">404 - PÁGINA NO ENCONTRADA</div>} />
            </Routes>
        </BrowserRouter>
    );
};

export default AppRouter;