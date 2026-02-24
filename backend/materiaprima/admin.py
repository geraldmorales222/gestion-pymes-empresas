# backend/materiaprima/admin.py
from django.contrib import admin
from django.contrib.auth.hashers import make_password 
from django import forms
from django.contrib import messages
from .models import (
    Producto, Empresa, NivelSuscripcion, PerfilUsuario, 
    Categoria, Proveedor, Bodega, RolEmpresa, UsuarioEmpresa, 
    OrdenDeCompra, LineaDeCompra, Cliente, Venta, DetalleVenta, Tarea
)

# ----------------------------------------------------
# --- Helpers ---
# ----------------------------------------------------
def get_user_company(user):
    """Auxiliar para obtener la empresa vinculada al staff del admin."""
    try:
        return PerfilUsuario.objects.get(usuario=user).empresa
    except PerfilUsuario.DoesNotExist:
        return None

# ----------------------------------------------------
# --- Inlines (Edición anidada) ---
# ----------------------------------------------------
class LineaDeCompraInline(admin.TabularInline):
    model = LineaDeCompra
    extra = 0
    readonly_fields = ('subtotal',)

class DetalleVentaInline(admin.TabularInline):
    model = DetalleVenta
    extra = 0
    readonly_fields = ('subtotal',)

# ----------------------------------------------------
# --- Clases de Administración ---
# ----------------------------------------------------

@admin.register(Empresa)
class EmpresaAdmin(admin.ModelAdmin):
    list_display = ('nombre_empresa', 'rut', 'nivel_suscripcion', 'email_empresa', 'esta_activa') 
    list_filter = ('nivel_suscripcion', 'esta_activa')
    search_fields = ('nombre_empresa', 'rut')
    readonly_fields = ('password_empresa',)

    def save_model(self, request, obj, form, change):
        if not change or 'password_empresa' in form.changed_data:
            obj.password_empresa = make_password(obj.password_empresa)
        super().save_model(request, obj, form, change)

@admin.register(NivelSuscripcion)
class NivelSuscripcionAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'precio_mensual')

@admin.register(PerfilUsuario)
class PerfilUsuarioAdmin(admin.ModelAdmin):
    list_display = ('usuario', 'empresa', 'rol') 
    list_filter = ('empresa', 'rol')
    search_fields = ('usuario__username', 'empresa__nombre_empresa')

@admin.register(Producto) 
class ProductoAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'codigo_barra', 'tipo', 'empresa', 'stock_actual', 'stock_minimo', 'precio_referencial', 'estado_activo')
    list_filter = ('empresa', 'tipo', 'estado_activo') 
    search_fields = ('nombre', 'codigo_barra')
    readonly_fields = ('ultima_actualizacion',)
    list_select_related = ('empresa', 'categoria') # 🚀 Optimización SQL

    def save_model(self, request, obj, form, change):
        if not obj.pk:
            empresa = get_user_company(request.user)
            if empresa: obj.empresa = empresa
        super().save_model(request, obj, form, change)

@admin.register(Categoria)
class CategoriaAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'empresa')
    list_filter = ('empresa',)
    
    def save_model(self, request, obj, form, change):
        if not obj.pk and not obj.empresa:
            obj.empresa = get_user_company(request.user)
        super().save_model(request, obj, form, change)

@admin.register(Proveedor)
class ProveedorAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'empresa', 'rut', 'estado')
    list_filter = ('empresa', 'estado')
    search_fields = ('nombre', 'rut')

@admin.register(Bodega)
class BodegaAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'empresa')
    list_filter = ('empresa',)

@admin.register(RolEmpresa)
class RolEmpresaAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'descripcion')

@admin.register(UsuarioEmpresa)
class UsuarioEmpresaAdmin(admin.ModelAdmin):
    list_display = ('nombre_usuario', 'empresa', 'rol')
    search_fields = ('nombre_usuario', 'empresa__nombre_empresa')
    
    def save_model(self, request, obj, form, change):
        # El modelo UsuarioEmpresa ya tiene la lógica de hash en su save()
        super().save_model(request, obj, form, change)

@admin.register(OrdenDeCompra)
class OrdenDeCompraAdmin(admin.ModelAdmin):
    list_display = ('id', 'empresa', 'proveedor', 'fecha_compra', 'monto_total', 'estado')
    list_filter = ('estado', 'fecha_compra', 'empresa')
    search_fields = ('proveedor__nombre', 'id')
    inlines = [LineaDeCompraInline]
    list_select_related = ('empresa', 'proveedor') # 🚀 Optimización SQL

@admin.register(Cliente)
class ClienteAdmin(admin.ModelAdmin):
    list_display = ('nombre', 'rut', 'email', 'empresa', 'activo')
    list_filter = ('activo', 'empresa')
    search_fields = ('nombre', 'rut', 'email')
    
    def save_model(self, request, obj, form, change):
        if not obj.pk:
            obj.empresa = get_user_company(request.user)
        super().save_model(request, obj, form, change)

@admin.register(Venta)
class VentaAdmin(admin.ModelAdmin):
    list_display = ('id', 'empresa', 'cliente', 'fecha_venta', 'monto_total', 'estado')
    list_filter = ('estado', 'fecha_venta', 'empresa')
    search_fields = ('cliente__nombre', 'id', 'empresa__nombre_empresa') # Corregido campo
    inlines = [DetalleVentaInline]
    date_hierarchy = 'fecha_venta'
    list_select_related = ('empresa', 'cliente') # 🚀 Optimización SQL

@admin.register(Tarea)
class TareaAdmin(admin.ModelAdmin):
    # Esto hará que la tabla sea legible y filtrable en el admin
    list_display = ('descripcion', 'empresa', 'completada', 'fecha_creacion')
    list_filter = ('completada', 'empresa')
    search_fields = ('descripcion',)