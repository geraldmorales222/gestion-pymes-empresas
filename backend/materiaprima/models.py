# backend/materiaprima/models.py
from django.utils import timezone
from django.db import models
from decimal import Decimal, ROUND_HALF_UP
from django.contrib.auth.models import User 
from django.contrib.auth.hashers import check_password, make_password
from django.core.validators import MinValueValidator

# ----------------------------------------------------------------------------------
# 🛑 CONSTANTES Y CHOICES
# ----------------------------------------------------------------------------------
ROL_CHOICES = (
    ('admin', 'Administrador'), 
    ('standard', 'Estándar'), 
)
TIPO_ITEM_CHOICES = (
    ('insumo', 'Insumo/Materia Prima'), 
    ('producto', 'Producto Terminado/Venta'),
    ('activo_fijo', 'Activo Fijo/Herramienta'),
)
ESTADO_PROVEEDOR_CHOICES = (
    ('activo', 'Activo'),
    ('inactivo', 'Inactivo'),
    ('suspendido', 'Suspendido'),
)

# ----------------------------------------------------------------------------------
# 1. MODELO DE NIVELES DE SUSCRIPCIÓN
# ----------------------------------------------------------------------------------
class NivelSuscripcion(models.Model):
    nombre = models.CharField(max_length=50, unique=True, verbose_name="Nombre del Plan")
    precio_mensual = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    modulos_habilitados = models.JSONField(default=list, verbose_name="Módulos Habilitados") 
    
    class Meta:
        verbose_name_plural = "Niveles de Suscripción"
    
    def __str__(self):
        return self.nombre

# ----------------------------------------------------------------------------------
# 2. MODELO DE EMPRESA (TENANT)
# ----------------------------------------------------------------------------------
class Empresa(models.Model):
    nombre_empresa = models.CharField(max_length=255, unique=True, verbose_name="Nombre de la Empresa")
    rut = models.CharField(max_length=20, unique=True, blank=True, null=True)
    email_empresa = models.EmailField(unique=True, max_length=254)
    password_empresa = models.CharField(max_length=128)
    nivel_suscripcion = models.ForeignKey(NivelSuscripcion, on_delete=models.PROTECT)
    esta_activa = models.BooleanField(default=True)

    class Meta:
        verbose_name_plural = "Empresas"
        indexes = [
            models.Index(fields=['esta_activa']),
        ]
    
    def check_password_empresa(self, raw_password):
        return check_password(raw_password, self.password_empresa)

    def __str__(self):
        return self.nombre_empresa

# --------------------------------------------------------------------
# 3. ROLES Y USUARIOS DE EMPRESA
# --------------------------------------------------------------------
class RolEmpresa(models.Model):
    nombre = models.CharField(max_length=50, unique=True)
    descripcion = models.TextField()
    def __str__(self): return self.nombre

class UsuarioEmpresa(models.Model):
    nombre_usuario = models.CharField(max_length=150, unique=True)
    password = models.CharField(max_length=128)
    empresa = models.ForeignKey(Empresa, on_delete=models.CASCADE)
    rol = models.ForeignKey(RolEmpresa, on_delete=models.PROTECT)

    class Meta:
        verbose_name_plural = 'Usuarios de Empresa'
        indexes = [
            models.Index(fields=['empresa', 'nombre_usuario']),
        ]
        
    def save(self, *args, **kwargs):
        if not self.password.startswith('pbkdf2_sha256$'):
            self.password = make_password(self.password) 
        super().save(*args, **kwargs)

    def check_password(self, raw_password):
        return check_password(raw_password, self.password)

class PerfilUsuario(models.Model):
    usuario = models.OneToOneField(User, on_delete=models.CASCADE)
    empresa = models.ForeignKey(Empresa, on_delete=models.CASCADE)
    rol = models.CharField(max_length=10, choices=ROL_CHOICES, default='standard')

# ----------------------------------------------------------------------------------
# 4. MAESTROS (CATEGORÍAS, PROVEEDORES, BODEGAS)
# ----------------------------------------------------------------------------------
class Categoria(models.Model):
    empresa = models.ForeignKey(Empresa, on_delete=models.CASCADE, null=True, blank=True)
    nombre = models.CharField(max_length=100)
    descripcion = models.TextField(blank=True, null=True)

    class Meta:
        ordering = ['nombre']
        verbose_name_plural = "Categorías"
        unique_together = ('nombre', 'empresa')
        indexes = [
            models.Index(fields=['empresa', 'nombre']),
        ]
    
    def __str__(self): return self.nombre 

class Proveedor(models.Model):
    empresa = models.ForeignKey(Empresa, on_delete=models.CASCADE)
    nombre = models.CharField(max_length=255)
    rut = models.CharField(max_length=20, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    # ✅ Añadimos los campos que el serializador y el front están pidiendo
    telefono = models.CharField(max_length=20, blank=True, null=True)
    direccion = models.CharField(max_length=255, blank=True, null=True)
    rubro = models.CharField(max_length=100, blank=True, null=True)
    estado = models.CharField(max_length=20, choices=ESTADO_PROVEEDOR_CHOICES, default='activo')
    motivo_estado = models.TextField(blank=True, null=True)

    class Meta: 
        verbose_name_plural = "Proveedores"
        unique_together = ('nombre', 'empresa')
        indexes = [
            models.Index(fields=['empresa', 'rut']),
            models.Index(fields=['empresa', 'estado']),
        ]
    
    def __str__(self): return self.nombre

class Bodega(models.Model):
    ordering = ['id']
    empresa = models.ForeignKey(Empresa, on_delete=models.CASCADE)
    nombre = models.CharField(max_length=100)
    descripcion = models.TextField(blank=True, null=True)
    
    class Meta:
        unique_together = ('nombre', 'empresa') 
    def __str__(self): return self.nombre

# --------------------------------------------------------------------
# 5. INVENTARIO (PRODUCTOS)
# --------------------------------------------------------------------
class ItemInventarioBase(models.Model):
    empresa = models.ForeignKey(Empresa, on_delete=models.CASCADE, related_name='%(class)s_items')
    nombre = models.CharField(max_length=255)
    codigo_barra = models.CharField(max_length=100, blank=True, null=True)
    tipo = models.CharField(max_length=20, choices=TIPO_ITEM_CHOICES, default='insumo')
    unidad_medida = models.CharField(max_length=50)
    categoria = models.ForeignKey(Categoria, on_delete=models.SET_NULL, null=True, blank=True)
    stock_actual = models.DecimalField(max_digits=13, decimal_places=2, default=0, validators=[MinValueValidator(0)])
    stock_minimo = models.DecimalField(max_digits=13, decimal_places=2, default=0, validators=[MinValueValidator(0)])
    ultima_actualizacion = models.DateTimeField(auto_now=True)
    estado_activo = models.BooleanField(default=True)

    class Meta:
        abstract = True

class Producto(ItemInventarioBase): 
    proveedor_principal = models.ForeignKey(Proveedor, on_delete=models.SET_NULL, null=True, blank=True)
    costo_unitario = models.DecimalField(max_digits=13, decimal_places=2, default=0, validators=[MinValueValidator(0)])
    precio_referencial = models.DecimalField(max_digits=13, decimal_places=2, default=0, validators=[MinValueValidator(0)])
    ultima_fecha_compra = models.DateField(null=True, blank=True)
    ultimo_precio_compra = models.DecimalField(max_digits=15, decimal_places=2, default=Decimal(0))
    
    class Meta:
        verbose_name_plural = "Productos"
        indexes = [
            models.Index(fields=['empresa', 'codigo_barra']),
            models.Index(fields=['empresa', 'tipo', 'estado_activo']),
        ]

    @property
    def valor_total(self):
        total = self.stock_actual * self.costo_unitario
        return total.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)

    def __str__(self): return f"{self.nombre} ({self.unidad_medida})"

# --------------------------------------------------------------------
# 6. COMPRAS (EGRESOS)
# --------------------------------------------------------------------
class OrdenDeCompra(models.Model):
    ESTADO_COMPRA = (('borrador', 'Borrador'), ('pendiente', 'Pendiente'), ('completada', 'Completada'), ('anulada', 'Anulada'))
    empresa = models.ForeignKey(Empresa, on_delete=models.CASCADE)
    proveedor = models.ForeignKey(Proveedor, on_delete=models.PROTECT)
    fecha_compra = models.DateField(db_index=True)
    monto_total = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    estado = models.CharField(max_length=20, choices=ESTADO_COMPRA, default='borrador', db_index=True)
    fecha_registro = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=['empresa', 'fecha_compra', 'estado']),
        ]

class LineaDeCompra(models.Model):
    orden = models.ForeignKey(OrdenDeCompra, related_name='lineas', on_delete=models.CASCADE)
    producto = models.ForeignKey(Producto, on_delete=models.PROTECT)
    cantidad = models.DecimalField(max_digits=13, decimal_places=2)
    precio_unitario = models.DecimalField(max_digits=13, decimal_places=2)
    subtotal = models.DecimalField(max_digits=15, decimal_places=2, editable=False)

    def save(self, *args, **kwargs):
        self.subtotal = Decimal(str(self.cantidad)) * Decimal(str(self.precio_unitario))
        super().save(*args, **kwargs)

# --------------------------------------------------------------------
# 7. VENTAS (INGRESOS) Y CLIENTES
# --------------------------------------------------------------------
class Cliente(models.Model):
    empresa = models.ForeignKey(Empresa, on_delete=models.CASCADE)
    nombre = models.CharField(max_length=255)
    rut = models.CharField(max_length=12, db_index=True) 
    email = models.EmailField(db_index=True)
    activo = models.BooleanField(default=True, db_index=True)
    fecha_registro = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [['empresa', 'rut'], ['empresa', 'email']]
        indexes = [
            models.Index(fields=['empresa', 'rut']),
            models.Index(fields=['empresa', 'nombre']),
        ]

    def __str__(self): return f"{self.nombre} ({self.rut}) - {self.empresa.nombre_empresa}"

class Venta(models.Model):
    METODOS_PAGO = [('efectivo', 'Efectivo'), ('transferencia', 'Transferencia'), ('tarjeta', 'Tarjeta'), ('credito', 'Crédito Empresa')]
    ESTADOS_VENTA = [('borrador', 'Borrador'), ('completada', 'Completada'), ('anulada', 'Anulada')]

    empresa = models.ForeignKey(Empresa, on_delete=models.CASCADE, related_name='modulo_ventas')
    cliente = models.ForeignKey(Cliente, on_delete=models.PROTECT)
    fecha_venta = models.DateField(default=timezone.now, db_index=True)
    monto_total = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    metodo_pago = models.CharField(max_length=20, choices=METODOS_PAGO, default='efectivo')
    estado = models.CharField(max_length=20, choices=ESTADOS_VENTA, default='completada', db_index=True)
    
    class Meta:
        indexes = [
            models.Index(fields=['empresa', 'fecha_venta']),
            models.Index(fields=['empresa', 'estado']),
        ]

    def __str__(self):
        return f"Venta {self.id} | {self.empresa.nombre_empresa}"

class DetalleVenta(models.Model):
    venta = models.ForeignKey(Venta, related_name='lineas', on_delete=models.CASCADE)
    producto = models.ForeignKey(Producto, on_delete=models.PROTECT)
    cantidad = models.DecimalField(max_digits=12, decimal_places=2, validators=[MinValueValidator(Decimal('0.01'))])
    precio_unitario = models.DecimalField(max_digits=12, decimal_places=2)
    subtotal = models.DecimalField(max_digits=15, decimal_places=2, editable=False)

    def save(self, *args, **kwargs):
        # 🚀 Garantía de integridad: Cálculo forzoso antes de insertar en DB
        self.subtotal = Decimal(str(self.cantidad)) * Decimal(str(self.precio_unitario))
        super().save(*args, **kwargs)

# --------------------------------------------------------------------
# 8. AJUSTES DE STOCK
# --------------------------------------------------------------------
class AjusteStock(models.Model):
    empresa = models.ForeignKey(Empresa, on_delete=models.CASCADE)
    producto = models.ForeignKey(Producto, on_delete=models.PROTECT)
    tipo = models.CharField(max_length=15, choices=(('aumento', 'Aumento'), ('disminucion', 'Disminución')))
    cantidad_ajustada = models.DecimalField(max_digits=13, decimal_places=2, validators=[MinValueValidator(Decimal('0.01'))])
    motivo = models.TextField()
    fecha_ajuste = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=['empresa', 'producto']),
        ]


class Tarea(models.Model):
    # db_index=True crea un índice para búsquedas ultra rápidas por empresa
    empresa = models.ForeignKey(Empresa, on_delete=models.CASCADE, db_index=True)
    descripcion = models.CharField(max_length=255)
    completada = models.BooleanField(default=False, db_index=True) # Índice para filtrar rápido las pendientes
    fecha_creacion = models.DateTimeField(auto_now_add=True, db_index=True) # Índice para ordenar por fecha

    class Meta:
        # Crea un índice compuesto: la combinación más frecuente de búsqueda
        indexes = [
            models.Index(fields=['empresa', 'completada']),
            models.Index(fields=['empresa', '-fecha_creacion']),
        ]
        ordering = ['-fecha_creacion']