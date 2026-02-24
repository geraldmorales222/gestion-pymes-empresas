// src/views/auth/Login.tsx

import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom'; 
// Usamos ruta relativa para importar el cliente API y las interfaces de autenticación
import api, { EmpresaLoginResponse, UserLoginResponse, LoginFormState } from '../../api/api'; 
import { logout } from '../../utils/auth'; 
// Asume que useAuthContext está en un archivo de contexto de React
// import { useAuthContext } from '../../context/AuthContext'; 

// Estado inicial del formulario con sus tipos
const initialFormState: LoginFormState = {
    email_empresa: '',
    password_empresa: '',
    username: '',
    password: '',
};

const Login: React.FC = () => {
    // Definición de estados
    const [loginStep, setLoginStep] = useState<1 | 2>(1); // 1: Empresa, 2: Usuario
    const [empresaId, setEmpresaId] = useState<number | null>(null); // Guarda ID de la Fase 1
    const [empresaNombre, setEmpresaNombre] = useState<string>('');
    const [form, setForm] = useState<LoginFormState>(initialFormState);
    const [error, setError] = useState<string | null>(null);
    
    const navigate = useNavigate();
    // const { login } = useAuthContext(); // Si usas contexto para actualizar el estado global

    // Manejador genérico de cambios en inputs
    const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setForm(prevForm => ({ ...prevForm, [name]: value }));
    }, []);

    // 🛑 FASE 1: Login de Empresa (POST /login/empresa/)
    const handleEmpresaLogin = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        try {
            const response = await api.post<EmpresaLoginResponse>('/login/empresa/', {
                email_empresa: form.email_empresa,
                password_empresa: form.password_empresa,
            });

            // ÉXITO: Guardar datos de la empresa
            const { empresa_id, empresa_nombre } = response.data;
            
            setEmpresaId(empresa_id);
            setEmpresaNombre(empresa_nombre);
            
            // 🛑 CRÍTICO PARA PERSISTENCIA: Guardar el ID de la empresa al inicio del flujo
            localStorage.setItem('empresa_id', empresa_id.toString());
            localStorage.setItem('empresa_nombre', empresa_nombre);

            setForm(prevForm => ({ ...prevForm, username: '', password: '' }));
            setLoginStep(2); 

        } catch (err: any) {
            // Manejar errores 401 (Credenciales inválidas)
            console.error("Error Fase 1:", err);
            setError(err.response?.data?.error || "Error al verificar la empresa. Intente nuevamente.");
        }
    }, [form]);

    // 🛑 FASE 2: Login de Usuario (POST /login/usuario/)
    const handleUserLogin = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        
        // Codigo comentado para saber que hace
        // Obtiene el ID de la empresa del estado o de localStorage
        const currentEmpresaId = empresaId || localStorage.getItem('empresa_id');

        if (!currentEmpresaId) {
            setError("Error interno: Falta el ID de la empresa. Volviendo a la Fase 1.");
            logout();
            setLoginStep(1);
            return;
        }

        try {
            // Codigo comentado para saber que hace
            // Petición al backend con las credenciales y el ID de la empresa
            const response = await api.post<UserLoginResponse>('/login/usuario/', {
                username: form.username,
                password: form.password,
                empresa_id: currentEmpresaId,
            });

            // Codigo comentado para saber que hace
            // Desestructuramos los datos de la respuesta del backend
            const { nombre_usuario, rol, empresa_id, empresa_nombre } = response.data;
            
            // Codigo comentado para saber que hace
            // Generamos un token de marcador de posición único para la sesión (Temporal hasta usar JWT)
            const localToken = `user_session_${response.data.user_id}_${Date.now()}`;
            
            // 1. Guardar la sesión persistente (Usamos el token local)
            localStorage.setItem('auth_token', localToken);
            localStorage.setItem('user_rol', rol);
            localStorage.setItem('username', nombre_usuario);
            // Codigo comentado para saber que hace
            // Guardamos las claves de empresa (CRÍTICO para la persistencia)
            localStorage.setItem('empresa_id', empresa_id.toString());
            localStorage.setItem('empresa_nombre', empresa_nombre);
            
            // 2. Redireccionar basado en el rol
            const targetPath = (rol === 'admin' || rol === 'Administrador') 
                ? '/dashboard/categorias' 
                : '/dashboard/inventario'; 
            
            navigate(targetPath); 

        } catch (err: any) {
            console.error("Error Fase 2:", err);
            // Codigo comentado para saber que hace
            // Manejo de errores específicos del backend
            setError(err.response?.data?.error || "Credenciales de usuario inválidas. Verifique usuario y contraseña.");
        }
    }, [form, empresaId, navigate]);

    // Manejador para volver a la Fase 1
    const handleBackToEmpresa = useCallback(() => {
        logout(); // Limpia los datos de sesión por si acaso
        setLoginStep(1);
        setEmpresaId(null);
        setEmpresaNombre('');
        setForm(initialFormState); // Opcional: limpiar todos los campos
    }, []);


    return (
        <div className="login-container">
            <div className="card">
                <h1>
                    {loginStep === 1 
                        ? '🏢 Login de Empresa' 
                        : `👤 Login de Usuario | ${empresaNombre}`
                    }
                </h1>
                
                {error && <p className="error-message">{error}</p>}

                {/* --- FORMULARIO DE EMPRESA (Etapa 1) --- */}
                {loginStep === 1 && (
                    <form onSubmit={handleEmpresaLogin}>
                        <input name="email_empresa" value={form.email_empresa} onChange={handleChange} type="email" placeholder="Correo de Empresa" required />
                        <input name="password_empresa" value={form.password_empresa} onChange={handleChange} type="password" placeholder="Contraseña de Empresa" required />
                        <button type="submit">Continuar</button>
                    </form>
                )}

                {/* --- FORMULARIO DE USUARIO (Etapa 2) --- */}
                {loginStep === 2 && (
                    <form onSubmit={handleUserLogin}>
                        <p>Empresa: <strong>{empresaNombre}</strong></p>
                        <input name="username" value={form.username} onChange={handleChange} type="text" placeholder="Usuario/Email" required />
                        <input name="password" value={form.password} onChange={handleChange} type="password" placeholder="Contraseña de Usuario" required />
                        <button type="submit">Ingresar</button>
                        <button type="button" onClick={handleBackToEmpresa}>Cambiar Empresa</button>
                    </form>
                )}
            </div>
        </div>
    );
};

export default Login;