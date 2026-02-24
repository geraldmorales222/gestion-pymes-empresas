# backend/core/urls.py (Versión Corregida)

from django.contrib import admin
from django.urls import path, include 
from materiaprima import views

urlpatterns = [
    path('admin/', admin.site.urls),
    
    # 🛑 CRÍTICO: Dejar SOLO la inclusión del archivo que contiene el ROUTER
    path('api/v1/', include('materiaprima.urls')), 
    
    path('api/v1/login/empresa/', views.login_empresa_view, name='login-empresa'),
    path('api/v1/login/usuario/', views.login_usuario_view, name='login-usuario'),
]