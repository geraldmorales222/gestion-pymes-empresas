# backend/inventario/urls.py

from rest_framework.routers import DefaultRouter
from .views import ProductoTerminadoViewSet, LoteViewSet

router = DefaultRouter()

# 1. Ruta para Productos Terminados: /api/v1/productos/
router.register(r'productos', ProductoTerminadoViewSet) 

# 2. Ruta para Lotes: /api/v1/lotes/
router.register(r'lotes', LoteViewSet) 

# Exportamos las URLs generadas por el Router
urlpatterns = router.urls