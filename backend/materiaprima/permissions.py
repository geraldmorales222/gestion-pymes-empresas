# backend/materiaprima/permissions.py

from rest_framework import permissions
from .views import get_user_company # Importamos la función auxiliar clave
from .utils import get_user_company

# Clase de Permiso Personalizado
class IsCompanyAdmin(permissions.BasePermission):
    """
    Permite el acceso solo si el usuario autenticado tiene el rol 'admin'
    en su PerfilUsuario.
    """
    # Mensaje devuelto si el permiso es denegado
    message = 'Solo los administradores de la empresa pueden realizar esta acción.'

    def has_permission(self, request, view):
        # 1. El usuario debe estar autenticado
        if not request.user.is_authenticated:
            return False
            
        # 2. Usamos la función auxiliar para obtener el rol del usuario
        empresa, rol_actual = get_user_company(request.user)
        
        # 3. Permitimos si: 
        # a) El rol es 'admin' (acceso normal de administrador de la empresa)
        # b) El usuario es Superusuario de Django (acceso para mantenimiento)
        if rol_actual == 'admin' or request.user.is_superuser:
            return True
        
        # 4. En cualquier otro caso (estándar, sin perfil, sin empresa, etc.)
        return False