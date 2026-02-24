# backend/inventario/models.py

from django.db import models

# ----------------------------------------------------
# 1. Modelo: ProductoTerminado (La Tabla Principal)
# ----------------------------------------------------
class ProductoTerminado(models.Model):
    # Campo para la gestión de códigos (Requisito del informe)
    sku = models.CharField(max_length=100, unique=True)
    nombre = models.CharField(max_length=255)
    
    precio_venta = models.DecimalField(max_digits=10, decimal_places=2)
    
    # Campo que almacena el código que se leerá
    codigo_barra_qr = models.CharField(max_length=100, unique=True, null=True, blank=True)
    
    # El stock total será calculado por la suma de los lotes (no lo gestionamos directamente aquí)
    
    def __str__(self):
        return f"{self.nombre} ({self.sku})"

    class Meta:
        verbose_name_plural = "Productos Terminados"


# ----------------------------------------------------
# 2. Modelo: Lote (La Tabla Detalle)
# ----------------------------------------------------
class Lote(models.Model):
    # Clave Foránea: Relación UNO A MUCHOS. Un ProductoTerminado puede tener muchos Lotes.
    producto = models.ForeignKey(ProductoTerminado, on_delete=models.PROTECT) 
    # // ForeignKey: Crea la relación. on_delete=PROTECT: Evita que borres el Producto si aún tiene existencias de Lotes.
    
    codigo_lote = models.CharField(max_length=100, unique=True)
    
    cantidad_inicial = models.PositiveIntegerField()
    cantidad_actual = models.PositiveIntegerField()
    
    fecha_produccion = models.DateField()
    fecha_vencimiento = models.DateField(null=True, blank=True)
    # // null=True, blank=True: Permite que este campo sea opcional si el producto no vence.

    def __str__(self):
        return f"Lote {self.codigo_lote} de {self.producto.nombre}"

    class Meta:
        verbose_name_plural = "Lotes"
        ordering = ['fecha_produccion'] # // Ordenamos por fecha para facilitar la lógica FIFO (First In, First Out).