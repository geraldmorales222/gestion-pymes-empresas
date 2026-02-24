# backend/materiaprima/apps.py (AJUSTE)

from django.apps import AppConfig

# La clase de configuración de tu aplicación:
class MateriaprimaConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'materiaprima'
    
    # 🛑 CRÍTICO: Definimos el nombre legible que aparecerá en el Admin de Django
    verbose_name = "Gestión de Inventario"