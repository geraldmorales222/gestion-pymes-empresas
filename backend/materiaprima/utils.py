# backend/materiaprima/utils.py
from .models import PerfilUsuario, UsuarioEmpresa

def get_user_company(user, request=None):
    """
    Motor de identificación de Empresa y Rol (Multi-tenant).
    Optimizado con select_related para escala masiva.
    """
    if not user or not user.is_authenticated:
        return None, None
    
    # 🛑 1. FLUJO FRONT-END (UsuarioEmpresa) 🛑
    # El sistema de autenticación personalizado inyecta el ID en el request.
    usuario_empresa_id = getattr(request, '_usuario_empresa_id', None)
    
    if usuario_empresa_id:
        try:
            # 🚀 Optimización SQL: JOIN entre Usuario, Empresa y Rol en un solo viaje a la DB
            usuario_emp = UsuarioEmpresa.objects.select_related('empresa', 'rol').get(pk=usuario_empresa_id)
            return usuario_emp.empresa, usuario_emp.rol.nombre 
        except UsuarioEmpresa.DoesNotExist:
            return None, None
    
    # 🛑 2. FLUJO ADMINISTRATIVO (PerfilUsuario / Django Admin) 🛑
    # Fallback para superusuarios o staff logueados directamente en el panel Django.
    try:
        # 🚀 Optimización SQL: JOIN entre Perfil y Empresa
        perfil = PerfilUsuario.objects.select_related('empresa').get(usuario=user)
        return perfil.empresa, perfil.rol 
    except PerfilUsuario.DoesNotExist:
        # Si es superusuario sin perfil, no tiene empresa vinculada
        return None, None