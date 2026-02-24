# backend/inventario/views.py

from rest_framework import viewsets
from .models import ProductoTerminado, Lote
from .serializers import ProductoTerminadoSerializer, LoteSerializer

# ViewSet para manejar Productos Terminados
class ProductoTerminadoViewSet(viewsets.ModelViewSet):
    # Obtiene todos los productos terminados
    queryset = ProductoTerminado.objects.all()
    # Usa el serializador del producto terminado
    serializer_class = ProductoTerminadoSerializer

# ViewSet para manejar Lotes (Entradas y salidas específicas)
class LoteViewSet(viewsets.ModelViewSet):
    # Obtiene todos los lotes
    queryset = Lote.objects.all()
    # Usa el serializador del lote
    serializer_class = LoteSerializer