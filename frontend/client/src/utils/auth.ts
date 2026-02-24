// src/utils/auth.ts (MODIFICADO)

// Obtiene el Token de autenticación del almacenamiento local.
export const getToken = (): string | null => {
    return localStorage.getItem('auth_token');
};

// Obtiene el Rol del usuario, asegurando que sea un tipo válido.
export const getRole = (): 'admin' | 'standard' | null => {
    const role = localStorage.getItem('user_rol');
    // Codigo comentado para saber que hace
    // Añadimos 'Administrador' y 'Estándar' para mayor compatibilidad con el backend (RolEmpresa.nombre)
    if (role === 'admin' || role === 'standard' || role === 'Administrador' || role === 'Estándar') {
        // Codigo comentado para saber que hace
        // Devolvemos el rol normalizado (e.g., 'Administrador' -> 'admin')
        return role === 'admin' || role === 'Administrador' ? 'admin' : 'standard';
    }
    return null; // Devuelve null si no existe o no es un rol conocido
};

// Obtiene el ID de la empresa (CRÍTICO para saber dónde autenticarse)
export const getEmpresaId = (): number | null => {
    const id = localStorage.getItem('empresa_id');
    return id ? parseInt(id, 10) : null;
};

// Verifica si existe un Token, indicando que el usuario está autenticado.
export const isAuthenticated = (): boolean => {
    // Codigo comentado para saber que hace
    // Para considerarse autenticado, necesitamos Token Y la Empresa ID
    return !!getToken() && !!getEmpresaId();
};

// Elimina todos los datos de sesión para cerrar la sesión de forma limpia.
export const logout = (): void => {
    // Codigo comentado para saber que hace
    // Eliminamos todas las claves de sesión persistentes
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_rol');
    localStorage.removeItem('empresa_id'); // <--- CRÍTICO
    localStorage.removeItem('empresa_nombre'); // <--- CRÍTICO
    localStorage.removeItem('username'); // Opcional, pero bueno para limpiar
};