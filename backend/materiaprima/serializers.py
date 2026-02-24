# backend/materiaprima/serializers.py
from rest_framework import serializers
from rest_framework.exceptions import ValidationError 
from django.db import transaction, models as db_models
from decimal import Decimal
from .models import (
    Empresa, PerfilUsuario, NivelSuscripcion, 
    Categoria, Proveedor, Bodega, Producto, 
    UsuarioEmpresa, RolEmpresa, AjusteStock, 
    OrdenDeCompra, LineaDeCompra, Cliente, Venta, DetalleVenta, Tarea
)

# ----------------------------------------------------------------------------------
# --- 1. SERIALIZADORES DE DATOS MAESTROS ---
# ----------------------------------------------------------------------------------
class NivelSuscripcionSerializer(serializers.ModelSerializer):
    class Meta:
        model = NivelSuscripcion
        fields = '__all__'
        read_only_fields = ('modulos_habilitados',)

class EmpresaSerializer(serializers.ModelSerializer):
    nivel_suscripcion_nombre = serializers.ReadOnlyField(source='nivel_suscripcion.nombre')
    class Meta:
        model = Empresa
        fields = ('id', 'nombre_empresa', 'rut', 'email_empresa', 'nivel_suscripcion', 
                  'nivel_suscripcion_nombre', 'esta_activa')
        read_only_fields = ('esta_activa',)

class PerfilUsuarioSerializer(serializers.ModelSerializer):
    usuario_username = serializers.ReadOnlyField(source='usuario.username') 
    class Meta:
        model = PerfilUsuario
        fields = ('id', 'usuario', 'usuario_username', 'empresa', 'rol')
        read_only_fields = ('empresa',)

class CategoriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Categoria
        fields = ('id', 'nombre', 'descripcion')
        read_only_fields = ('empresa',)

class ProveedorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Proveedor
        fields = ('id', 'nombre', 'rut', 'email', 'telefono', 'direccion', 'rubro', 'estado', 'motivo_estado')
        read_only_fields = ('empresa',)

class BodegaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Bodega
        fields = ('id', 'nombre', 'descripcion')
        read_only_fields = ('empresa',)

# ----------------------------------------------------------------------------------
# --- 2. SERIALIZADOR DE PRODUCTO (OPTIMIZADO) ---
# ----------------------------------------------------------------------------------
class ProductoSerializer(serializers.ModelSerializer):
    categoria_nombre = serializers.ReadOnlyField(source='categoria.nombre')
    proveedor_nombre = serializers.ReadOnlyField(source='proveedor_principal.nombre')
    valor_total = serializers.ReadOnlyField() # Viene de la @property del modelo

    class Meta:
        model = Producto
        fields = [
            'id', 'nombre', 'codigo_barra', 'tipo', 'unidad_medida',
            'stock_actual', 'stock_minimo', 'estado_activo', 
            'categoria', 'categoria_nombre', 'proveedor_principal', 'proveedor_nombre', 
            'costo_unitario', 'precio_referencial', 'valor_total', 'ultima_actualizacion',
            'ultima_fecha_compra', 'ultimo_precio_compra'
        ]
        read_only_fields = ('id', 'empresa', 'ultima_actualizacion', 'valor_total')

    def validate(self, data):
        """Validación masiva de límites numéricos para evitar desbordamiento en DB."""
        MAX_VAL = Decimal('99999999999.99')
        fields = ['stock_actual', 'stock_minimo', 'costo_unitario', 'precio_referencial']
        for field in fields:
            val = data.get(field)
            if val and val > MAX_VAL:
                raise ValidationError({field: f"El valor excede el límite permitido."})
        return data

# ----------------------------------------------------------------------------------
# --- 3. COMPRAS (EGRESOS) ---
# ----------------------------------------------------------------------------------
class LineaDeCompraSerializer(serializers.ModelSerializer):
    producto_nombre = serializers.ReadOnlyField(source='producto.nombre')
    
    class Meta:
        model = LineaDeCompra
        fields = ['id', 'producto', 'producto_nombre', 'cantidad', 'precio_unitario', 'subtotal']
        read_only_fields = ('subtotal',)

class OrdenDeCompraSerializer(serializers.ModelSerializer):
    # 🚨 IMPORTANTE: "lineas" debe ser el related_name del ForeignKey en models.py
    lineas = LineaDeCompraSerializer(many=True, required=False) 
    proveedor_nombre = serializers.ReadOnlyField(source='proveedor.nombre')

    class Meta:
        model = OrdenDeCompra
        fields = [
            'id', 'empresa', 'proveedor', 'proveedor_nombre', 
            'fecha_compra', 'monto_total', 'estado', 'lineas'
        ]
        read_only_fields = ('empresa', 'monto_total')

    def create(self, validated_data):
        # 1. Extraemos las líneas. 
        # Si vienen del front-end como 'lineas', las procesamos.
        lineas_data = validated_data.pop('lineas', [])
        
        with transaction.atomic():
            orden = OrdenDeCompra.objects.create(**validated_data)
            total_acumulado = Decimal('0.00')

            for linea in lineas_data:
                cant = Decimal(str(linea.get('cantidad', 0)))
                precio = Decimal(str(linea.get('precio_unitario', 0)))
                sub_total_linea = cant * precio
                total_acumulado += sub_total_linea

                LineaDeCompra.objects.create(
                    orden=orden,
                    producto=linea.get('producto'),
                    cantidad=cant,
                    precio_unitario=precio,
                    subtotal=sub_total_linea
                )
            
            # 2. Guardamos el total calculado
            orden.monto_total = total_acumulado
            orden.save()

        return orden

    # 🚀 AGREGAMOS ESTO: Asegura que el listado siempre traiga las líneas frescas de la DB
    def to_representation(self, instance):
        representation = super().to_representation(instance)
        # Forzamos que las líneas se serialicen usando el related_name del modelo
        # Si en tu modelo pusiste related_name='lineas', esto funcionará perfecto
        representation['lineas'] = LineaDeCompraSerializer(instance.lineas.all(), many=True).data
        return representation

# ----------------------------------------------------------------------------------
# --- 4. VENTAS (INGRESOS) Y CLIENTES ---
# ----------------------------------------------------------------------------------
class ClienteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Cliente
        fields = '__all__'
        read_only_fields = ('id', 'empresa', 'fecha_registro')

    def validate_rut(self, value):
        """Normalización de RUT para optimizar índices de búsqueda."""
        rut = value.replace(".", "").replace(" ", "").upper()
        return f"{rut[:-1]}-{rut[-1:]}" if "-" not in rut else rut

class DetalleVentaSerializer(serializers.ModelSerializer):
    producto_nombre = serializers.ReadOnlyField(source='producto.nombre')
    class Meta:
        model = DetalleVenta
        fields = ['id', 'producto', 'producto_nombre', 'cantidad', 'precio_unitario', 'subtotal']
        read_only_fields = ('subtotal',)

class VentaSerializer(serializers.ModelSerializer):
    lineas = DetalleVentaSerializer(many=True)
    cliente_nombre = serializers.ReadOnlyField(source='cliente.nombre')

    class Meta:
        model = Venta
        fields = ['id', 'cliente', 'cliente_nombre', 'fecha_venta', 'monto_total', 'metodo_pago', 'estado', 'lineas']

    def create(self, validated_data):
        lineas_data = validated_data.pop('lineas')
        
        with transaction.atomic():
            venta = Venta.objects.create(**validated_data)
            
            for item in lineas_data:
                prod = item['producto']
                cant = item['cantidad']
                
                # 🚀 OPTIMIZACIÓN NIVEL EXPERTO: F() Expressions
                # La operación aritmética ocurre en el motor SQL, evitando Race Conditions
                updated = Producto.objects.filter(
                    pk=prod.pk, 
                    stock_actual__gte=cant # Validación de stock a nivel SQL
                ).update(stock_actual=db_models.F('stock_actual') - cant)
                
                if not updated:
                    raise ValidationError(f"Stock insuficiente para {prod.nombre}. La transacción ha sido revertida.")
                
                # El subtotal se calcula automáticamente en el DetalleVenta.save() del modelo
                DetalleVenta.objects.create(venta=venta, **item)
            
            return venta

# ----------------------------------------------------------------------------------
# --- 5. AJUSTES DE STOCK ---
# ----------------------------------------------------------------------------------
class AjusteStockSerializer(serializers.ModelSerializer):
    producto_nombre = serializers.ReadOnlyField(source='producto.nombre')
    class Meta:
        model = AjusteStock
        fields = '__all__'
        read_only_fields = ('empresa', 'fecha_ajuste')


class TareaSerializer(serializers.ModelSerializer):
    # Definimos el campo empresa como de solo lectura porque se asigna 
    # automáticamente en el ViewSet basándose en el usuario autenticado.
    class Meta:
        model = Tarea
        fields = ['id', 'descripcion', 'completada', 'fecha_creacion']
        read_only_fields = ['id', 'fecha_creacion']

    def validate_descripcion(self, value):
        """
        Validación básica para asegurar que la tarea no llegue vacía.
        """
        if not value.strip():
            raise serializers.ValidationError("La descripción de la tarea no puede estar vacía.")
        return value