# backend/materiaprima/authentication.py

from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from django.contrib.auth.models import User
from .models import UsuarioEmpresa

class UsuarioEmpresaAuthentication(BaseAuthentication):
    """
    Autenticador personalizado.
    Valida el token de sesión simple del front-end ("Token user_session_ID_TIMESTAMP")
    y adjunta el ID del UsuarioEmpresa a la solicitud para uso posterior.
    """
    def authenticate(self, request):
        # Codigo comentado para saber que hace
        # 1. Obtiene el encabezado de autorización
        auth_header = request.META.get('HTTP_AUTHORIZATION')
        
        if not auth_header:
            return None

        try:
            # Codigo comentado para saber que hace
            # Espera que el token venga en formato "Token XXXXX"
            auth_type, token_value = auth_header.split()
        except ValueError:
            return None

        if auth_type.lower() != 'token':
            return None
        
        # Codigo comentado para saber que hace
        # 2. Verifica si el token es el generado por nuestro front-end
        if token_value.startswith('user_session_'):
            try:
                # Codigo comentado para saber que hace
                # Extrae el ID del UsuarioEmpresa: 'user_session_12_167823456789' -> '12'
                parts = token_value.split('_')
                if len(parts) < 3:
                     raise ValueError
                
                usuario_empresa_id = int(parts[2])
                
            except (IndexError, ValueError):
                raise AuthenticationFailed('Token de sesión mal formado.')

            # Codigo comentado para saber que hace
            # 3. Buscamos el UsuarioEmpresa real (Solo para verificar su existencia)
            try:
                UsuarioEmpresa.objects.get(pk=usuario_empresa_id)
            except UsuarioEmpresa.DoesNotExist:
                raise AuthenticationFailed('Usuario de empresa no encontrado o token inválido.')
            
            # Codigo comentado para saber que hace
            # 4. CRÍTICO: Usamos el Superusuario de Django (ID=1) como proxy para DRF.
            #    DRF requiere un objeto 'User' en request.user.
            try:
                django_user = User.objects.get(pk=1) 
            except User.DoesNotExist:
                # Codigo comentado para saber que hace
                # Si el superusuario no existe, el sistema no puede funcionar
                raise AuthenticationFailed('Superusuario proxy no encontrado. Ejecute createsuperuser.')

            # Codigo comentado para saber que hace
            # 5. Adjuntamos el ID REAL del UsuarioEmpresa a la solicitud
            request._usuario_empresa_id = usuario_empresa_id

            # Codigo comentado para saber que hace
            # 6. Devolvemos el User proxy y el token
            return (django_user, token_value)

        # Codigo comentado para saber que hace
        # Si no es nuestro token, intentará usar el TokenAuth de Django (si está configurado)
        return None