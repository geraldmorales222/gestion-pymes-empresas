// src/router/PrivateRoute.tsx

import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { isAuthenticated, getRole } from '../utils/auth'; // Funciones para obtener la sesión

interface PrivateRouteProps {
    // Definimos el rol que esta ruta específica requiere
    requiredRole: 'admin' | 'standard' | 'any'; 
}

const PrivateRoute: React.FC<PrivateRouteProps> = ({ requiredRole }) => {
    
    // 1. Verificar Autenticación
    if (!isAuthenticated()) {
        // Si no hay Token, siempre redirigir al login
        return <Navigate to="/login" replace />;
    }

    const userRole = getRole();

    // 2. Verificar Rol
    if (requiredRole !== 'any' && userRole !== requiredRole) {
        // Si el usuario tiene un rol pero no es el requerido
        console.warn(`Acceso denegado: Rol requerido: ${requiredRole}, Rol de usuario: ${userRole}`);
        
        // Redirigir a una página de error o a la base de su propio dashboard
        return <Navigate to="/acceso-denegado" replace />;
    }

    // 3. Permiso Consedido: Renderiza la ruta hija (Outlet)
    return <Outlet />;
};

export default PrivateRoute;