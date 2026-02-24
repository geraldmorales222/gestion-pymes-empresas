// vite.config.ts

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

export default defineConfig({
  plugins: [react()],
  // ----------------------------------------------------------------------
  // CONFIGURACIÓN CLAVE PARA RESOLVER MÚLTIPLES COPIAS DE REACT (HOOKS FAIL)
  // ----------------------------------------------------------------------
  resolve: {
    // 1. Alias para forzar que todos los imports de React/React-DOM apunten
    //    a la misma carpeta node_modules del proyecto.
    alias: {
      // ⚠️ ¡ACTUALIZA ESTAS RUTAS CON LA RUTA REAL DE TU PROYECTO!
      'react': 'C:/Users/GM/Desktop/Proyectos/gestion_empresarial/frontend/client/node_modules/react',
      'react-dom': 'C:/Users/GM/Desktop/Proyectos/gestion_empresarial/frontend/client/node_modules/react-dom',
    },
    // Le dice a Vite qué extensiones buscar
    extensions: ['.ts', '.tsx', '.js', '.jsx', '.json'],
  },
  
  // ----------------------------------------------------------------------
  // CONFIGURACIÓN DE PROXY Y OPTIMIZACIÓN
  // ----------------------------------------------------------------------
  optimizeDeps: {
    // Forzamos a Vite a incluir las librerías en su optimización
    include: ['axios'],
  },
  server: {
    port: 3000, 
    proxy: {
      '/api/v1': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
      }
    }
  }
});