# backend/materiaprima/urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views 

# Inicializamos el router de DRF
router = DefaultRouter()

# ----------------------------------------------------------------------------------
# 🛑 REGISTRO DE VIEWSETS (RUTAS DINÁMICAS CRUD Y ACCIONES EXTRA) 🛑
# ----------------------------------------------------------------------------------

# 1. Gestión de Productos e Inventario -> /api/v1/productos/
router.register(r'productos', views.ProductoViewSet, basename='producto') 

# 2. Gestión de Categorías -> /api/v1/categorias/
router.register(r'categorias', views.CategoriaViewSet, basename='categoria')

# 3. Gestión de Proveedores -> /api/v1/proveedores/
router.register(r'proveedores', views.ProveedorViewSet, basename='proveedor')

# 4. Gestión de Bodegas -> /api/v1/bodegas/
router.register(r'bodegas', views.BodegaViewSet, basename='bodega')

# 5. Gestión de Perfiles de Usuario -> /api/v1/usuarios/
router.register(r'usuarios', views.PerfilUsuarioViewSet, basename='perfiles-usuario')

# 6. Gestión de Compras (Egresos) -> /api/v1/compras/
router.register(r'compras', views.OrdenDeCompraViewSet, basename='orden-compra')

# 7. Gestión de Clientes -> /api/v1/clientes/
router.register(r'clientes', views.ClienteViewSet, basename='cliente')

# 8. Gestión de Ventas (Ingresos) -> /api/v1/ventas/
router.register(r'ventas', views.VentaViewSet, basename='venta')

# 9. Gestión de Reportes y Estadísticas -> /api/v1/reportes/
router.register(r'reportes', views.ReportesViewSet, basename='reportes')

# 10. ✅ Gestión de Tareas Personalizadas (NUEVO) -> /api/v1/tareas/
# Optimizado para multi-empresa con índices en el modelo
router.register(r'tareas', views.TareaViewSet, basename='tarea')

# ----------------------------------------------------------------------------------
# 🛑 RUTAS PERSONALIZADAS Y AUTENTICACIÓN 🛑
# ----------------------------------------------------------------------------------
urlpatterns = [
    # Incluye todas las rutas generadas automáticamente por el router (CRUDs)
    path('', include(router.urls)),
    
    # Endpoints de Autenticación Multi-tenant
    path('login/empresa/', views.login_empresa_view, name='login-empresa'), 
    path('login/usuario/', views.login_usuario_view, name='login-usuario'), 
    
    # Nota: Si descomentas EmpresaViewSet en el futuro, regístralo arriba en el router.
]