# backend/inventario/serializers.py

from rest_framework import serializers
from .models import ProductoTerminado, Lote

# Serializador para la tabla Lote
class LoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lote
        # Incluimos todos los campos, incluyendo la clave foránea 'producto'.
        fields = '__all__' 

# Serializador para la tabla Producto Terminado
class ProductoTerminadoSerializer(serializers.ModelSerializer):
    # Opcional pero recomendado: Ver los lotes asociados al producto.
    # lotes = LoteSerializer(many=True, read_only=True, source='lote_set')
    # Nota: Usaremos esta lógica compleja después de la prueba inicial para simplificar.
    
    class Meta:
        model = ProductoTerminado
        fields = '__all__'