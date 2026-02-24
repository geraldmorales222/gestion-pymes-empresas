# backend/materiaprima/views.py
from rest_framework import viewsets, status, filters
from rest_framework.decorators import api_view, permission_classes, action 
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny 
from rest_framework.exceptions import PermissionDenied, ValidationError 
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone
from django.db.models import Sum, F, Q
from django.db.models.functions import Coalesce, ExtractMonth, ExtractDay
from django.db import transaction


from .models import (
    Producto, PerfilUsuario, Empresa, NivelSuscripcion, 
    Categoria, Proveedor, Bodega, RolEmpresa, UsuarioEmpresa, 
    AjusteStock, OrdenDeCompra, Cliente, Venta, Tarea 
)
from .serializers import (
    ProductoSerializer, EmpresaSerializer, PerfilUsuarioSerializer, 
    NivelSuscripcionSerializer, CategoriaSerializer, ProveedorSerializer, 
    BodegaSerializer, OrdenDeCompraSerializer, ClienteSerializer, VentaSerializer,
    AjusteStockSerializer, TareaSerializer 
)
from .utils import get_user_company
from .permissions import IsCompanyAdmin 

# ----------------------------------------------------------------------------------
# 🔑 AUTENTICACIÓN (LOGIN EMPRESA Y USUARIO)
# ----------------------------------------------------------------------------------
@api_view(['POST'])
@permission_classes([AllowAny])
def login_empresa_view(request):
    email = request.data.get('email_empresa')
    password = request.data.get('password_empresa')
    try:
        empresa = Empresa.objects.get(email_empresa=email)
        if empresa.check_password_empresa(password):
            return Response({
                'empresa_id': empresa.pk,
                'empresa_nombre': empresa.nombre_empresa,
                'mensaje': 'Empresa verificada.'
            })
    except Empresa.DoesNotExist: pass
    return Response({'error': 'Credenciales de empresa inválidas.'}, status=401)

@api_view(['POST'])
@permission_classes([AllowAny])
def login_usuario_view(request):
    nombre_usuario = request.data.get('username') 
    password = request.data.get('password')
    empresa_id = request.data.get('empresa_id') 

    try:
        user_emp = UsuarioEmpresa.objects.get(nombre_usuario=nombre_usuario, empresa_id=empresa_id)
        if user_emp.check_password(password):
            if not user_emp.empresa.esta_activa:
                return Response({'error': 'Empresa inactiva.'}, status=401)
            return Response({
                'user_id': user_emp.pk,
                'nombre_usuario': user_emp.nombre_usuario,
                'rol': user_emp.rol.nombre,
                'empresa_id': user_emp.empresa.pk,
                'empresa_nombre': user_emp.empresa.nombre_empresa
            })
    except UsuarioEmpresa.DoesNotExist: pass
    return Response({'error': 'Credenciales de usuario inválidas.'}, status=401)

# ----------------------------------------------------------------------------------
# 📦 GESTIÓN DE PRODUCTOS E INVENTARIO
# ----------------------------------------------------------------------------------
class ProductoViewSet(viewsets.ModelViewSet):
    serializer_class = ProductoSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['tipo', 'categoria', 'estado_activo']
    search_fields = ['nombre', 'codigo_barra']

    def get_queryset(self):
        empresa, _ = get_user_company(self.request.user, request=self.request)
        return Producto.objects.filter(empresa=empresa).select_related('categoria', 'proveedor_principal').order_by('nombre')

    def perform_create(self, serializer):
        empresa, _ = get_user_company(self.request.user, request=self.request)
        serializer.save(empresa=empresa)

    @action(detail=False, methods=['get'], url_path='inversion-total')
    def inversion_total(self, request):
        queryset = self.filter_queryset(self.get_queryset()).filter(estado_activo=True)
        total = queryset.aggregate(
            res=Sum(F('stock_actual') * F('costo_unitario'))
        )['res'] or 0
        return Response({'inversion_total_mp': total})

# ----------------------------------------------------------------------------------
# 🛒 GESTIÓN DE COMPRAS (EGRESOS)
# ----------------------------------------------------------------------------------
class OrdenDeCompraViewSet(viewsets.ModelViewSet):
    serializer_class = OrdenDeCompraSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    search_fields = ['proveedor__nombre', 'id']
    queryset = OrdenDeCompra.objects.all()

    def get_queryset(self):
        empresa, _ = get_user_company(self.request.user, request=self.request)
        
        qs = OrdenDeCompra.objects.filter(empresa=empresa)\
            .select_related('proveedor')\
            .prefetch_related('lineas__producto')
        
        # Obtener parámetros
        anio = self.request.query_params.get('anio')
        mes = self.request.query_params.get('mes')
        fecha_compra = self.request.query_params.get('fecha_compra')
        estados = self.request.query_params.get('estado')

        # --- LÓGICA DE FILTRADO POR FECHA ---
        if fecha_compra:
            # Usamos __exact para asegurar coincidencia total de cadena YYYY-MM-DD
            qs = qs.filter(fecha_compra=fecha_compra)
        else:
            if anio:
                qs = qs.filter(fecha_compra__year=anio)
            if mes:
                qs = qs.filter(fecha_compra__month=mes)
            
        # --- FILTRADO POR ESTADOS ---
        if estados:
            if estados == 'pendientes':
                qs = qs.filter(estado__in=['borrador', 'pendiente'])
            else:
                lista_estados = [e.strip() for e in estados.split(',') if e.strip()]
                qs = qs.filter(estado__in=lista_estados)

        return qs.order_by('-fecha_compra')

    def perform_create(self, serializer):
        empresa, _ = get_user_company(self.request.user, request=self.request)
        serializer.save(empresa=empresa)

    @transaction.atomic
    @action(detail=True, methods=['post'])
    def marcar_recibida(self, request, pk=None):
        compra = self.get_object()
        if compra.estado not in ['pendiente', 'borrador']:
            return Response({'error': 'Estado de compra no válido para recibir.'}, status=400)
        
        for linea in compra.lineas.all():
            Producto.objects.filter(pk=linea.producto.pk).update(
                stock_actual=F('stock_actual') + linea.cantidad,
                costo_unitario=linea.precio_unitario,
                ultimo_precio_compra=linea.precio_unitario,
                ultima_fecha_compra=compra.fecha_compra
            )
        compra.estado = 'completada'
        compra.save()
        return Response({'status': 'Stock actualizado y compra completada.'})

    @action(detail=False, methods=['get'])
    def resumen_anual(self, request):
        anio = request.query_params.get('anio', timezone.now().year)
        empresa, _ = get_user_company(request.user, request=request)
        res = OrdenDeCompra.objects.filter(
            empresa=empresa, fecha_compra__year=anio, estado='completada'
        ).annotate(mes=ExtractMonth('fecha_compra'))\
         .values('mes')\
         .annotate(total=Sum('monto_total'))\
         .order_by('mes')
        return Response(res)

    @action(detail=False, methods=['get'])
    def resumen_mensual(self, request):
        anio = request.query_params.get('anio', timezone.now().year)
        mes = request.query_params.get('mes', timezone.now().month)
        empresa, _ = get_user_company(request.user, request=request)
        res = OrdenDeCompra.objects.filter(
            empresa=empresa, fecha_compra__year=anio, fecha_compra__month=mes, estado='completada'
        ).annotate(dia=ExtractDay('fecha_compra'))\
         .values('dia')\
         .annotate(total=Sum('monto_total'))\
         .order_by('dia')
        return Response(res)

# ----------------------------------------------------------------------------------
# 💰 GESTIÓN DE VENTAS (INGRESOS)
# ----------------------------------------------------------------------------------
class VentaViewSet(viewsets.ModelViewSet):
    serializer_class = VentaSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['estado']
    search_fields = ['cliente__nombre', 'id']

    def get_queryset(self):
        empresa, _ = get_user_company(self.request.user, request=self.request)
        qs = Venta.objects.filter(empresa=empresa).select_related('cliente').prefetch_related('lineas__producto')
        
        # Obtener parámetros de la URL
        anio = self.request.query_params.get('anio')
        mes = self.request.query_params.get('mes')
        fecha_venta = self.request.query_params.get('fecha_venta') # ⬅️ AGREGAR ESTO

        # 1. Filtro por fecha exacta (Para la vista diaria)
        if fecha_venta:
            qs = qs.filter(fecha_venta=fecha_venta)
        
        # 2. Filtros por año y mes (Para la vista mensual/anual)
        else:
            if anio: 
                qs = qs.filter(fecha_venta__year=anio)
            if mes: 
                qs = qs.filter(fecha_venta__month=mes)
        
        return qs.order_by('-fecha_venta')

    def perform_create(self, serializer):
        empresa, _ = get_user_company(self.request.user, request=self.request)
        serializer.save(empresa=empresa)

    @action(detail=False, methods=['get'])
    def resumen_anual(self, request):
        anio = request.query_params.get('anio', timezone.now().year)
        empresa, _ = get_user_company(request.user, request=request)
        res = Venta.objects.filter(empresa=empresa, fecha_venta__year=anio, estado='completada')\
            .annotate(mes=ExtractMonth('fecha_venta'))\
            .values('mes').annotate(total=Sum('monto_total')).order_by('mes')
        return Response(res)

    @action(detail=False, methods=['get'])
    def resumen_mensual(self, request):
        anio = request.query_params.get('anio', timezone.now().year)
        mes = request.query_params.get('mes', timezone.now().month)
        empresa, _ = get_user_company(request.user, request=request)
        res = Venta.objects.filter(empresa=empresa, fecha_venta__year=anio, fecha_venta__month=mes, estado='completada')\
            .annotate(dia=ExtractDay('fecha_venta'))\
            .values('dia').annotate(total=Sum('monto_total')).order_by('dia')
        return Response(res)

    @action(detail=True, methods=['post'])
    def anular(self, request, pk=None):
        venta = self.get_object()
        if venta.estado == 'anulada': return Response({'error': 'Ya está anulada.'}, status=400)
        with transaction.atomic():
            for linea in venta.lineas.all():
                Producto.objects.filter(pk=linea.producto.pk).update(stock_actual=F('stock_actual') + linea.cantidad)
            venta.estado = 'anulada'
            venta.save()
        return Response({'status': 'Venta anulada y stock devuelto.'})

# ----------------------------------------------------------------------------------
# 👥 CLIENTES Y MAESTROS
# ----------------------------------------------------------------------------------
class ClienteViewSet(viewsets.ModelViewSet):
    serializer_class = ClienteSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    search_fields = ['^nombre', '^rut']

    def get_queryset(self):
        empresa, _ = get_user_company(self.request.user, request=self.request)
        return Cliente.objects.filter(empresa=empresa).order_by('nombre')

    def perform_create(self, serializer):
        empresa, _ = get_user_company(self.request.user, request=self.request)
        serializer.save(empresa=empresa)

    @action(detail=False, methods=['get'], url_path='obtener-o-crear-nr')
    def obtener_o_crear_nr(self, request):
        emp_actual, _ = get_user_company(request.user, request=request)
        cliente, _ = Cliente.objects.get_or_create(
            empresa=emp_actual, rut="NR-001",
            defaults={'nombre': 'CLIENTE NO REGISTRADO', 'activo': True}
        )
        return Response({'cliente': self.get_serializer(cliente).data})

class CategoriaViewSet(viewsets.ModelViewSet):
    serializer_class = CategoriaSerializer
    def get_queryset(self):
        emp, _ = get_user_company(self.request.user, request=self.request)
        return Categoria.objects.filter(Q(empresa=emp) | Q(empresa=None))
    def perform_create(self, serializer):
        emp, _ = get_user_company(self.request.user, request=self.request)
        serializer.save(empresa=emp)

class ProveedorViewSet(viewsets.ModelViewSet):
    serializer_class = ProveedorSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    search_fields = ['nombre', 'rut']
    def get_queryset(self):
        emp, _ = get_user_company(self.request.user, request=self.request)
        return Proveedor.objects.filter(empresa=emp).order_by('nombre')
    def perform_create(self, serializer):
        emp, _ = get_user_company(self.request.user, request=self.request)
        serializer.save(empresa=emp)

class BodegaViewSet(viewsets.ModelViewSet):
    serializer_class = BodegaSerializer
    def get_queryset(self):
        emp, _ = get_user_company(self.request.user, request=self.request)
        return Bodega.objects.filter(empresa=emp)
    def perform_create(self, serializer):
        emp, _ = get_user_company(self.request.user, request=self.request)
        serializer.save(empresa=emp)

# ----------------------------------------------------------------------------------
# 🛡️ GESTIÓN DE SISTEMA (NUEVOS VIEWSETS REQUERIDOS)
# ----------------------------------------------------------------------------------
class PerfilUsuarioViewSet(viewsets.ModelViewSet):
    serializer_class = PerfilUsuarioSerializer
    permission_classes = [IsAuthenticated, IsCompanyAdmin]
    def get_queryset(self):
        emp, _ = get_user_company(self.request.user, request=self.request)
        return PerfilUsuario.objects.filter(empresa=emp)
    def perform_create(self, serializer):
        emp, _ = get_user_company(self.request.user, request=self.request)
        serializer.save(empresa=emp)

class EmpresaViewSet(viewsets.ModelViewSet):
    serializer_class = EmpresaSerializer
    permission_classes = [IsAuthenticated, IsCompanyAdmin]
    def get_queryset(self):
        emp, _ = get_user_company(self.request.user, request=self.request)
        return Empresa.objects.filter(pk=emp.pk)

class NivelSuscripcionViewSet(viewsets.ModelViewSet):
    serializer_class = NivelSuscripcionSerializer
    queryset = NivelSuscripcion.objects.all().order_by('precio_mensual')

class AjusteStockViewSet(viewsets.ModelViewSet):
    serializer_class = AjusteStockSerializer
    def get_queryset(self):
        emp, _ = get_user_company(self.request.user, request=self.request)
        return AjusteStock.objects.filter(empresa=emp).select_related('producto')
    def perform_create(self, serializer):
        emp, _ = get_user_company(self.request.user, request=self.request)
        serializer.save(empresa=emp)

class ReportesViewSet(viewsets.ViewSet):
    """
    ViewSet para generar estadísticas y reportes visuales de Ventas vs Compras.
    """
    # permission_classes = [IsAuthenticated] # Descomenta si usas autenticación por token

    @action(detail=False, methods=['get'])
    def dashboard_anual(self, request):
        # 1. Obtener parámetros y contexto de empresa
        anio = request.query_params.get('anio', timezone.now().year)
        mes_raw = request.query_params.get('mes')
        
        try:
            empresa, _ = get_user_company(request.user, request=request)
        except Exception as e:
            return Response({"error": "No se pudo identificar la empresa."}, status=403)

        # 2. Configurar filtros base (Solo registros completados de la empresa en el año)
        filtros_v = {
            'empresa': empresa, 
            'fecha_venta__year': anio, 
            'estado': 'completada'
        }
        filtros_c = {
            'empresa': empresa, 
            'fecha_compra__year': anio, 
            'estado': 'completada'
        }

        # 3. Lógica de filtrado Mensual vs Anual
        # Validamos si mes_raw es un número válido (1-12)
        es_mensual = False
        if mes_raw and mes_raw not in ["", "null", "undefined", "Anual"]:
            try:
                mes_int = int(mes_raw)
                if 1 <= mes_int <= 12:
                    filtros_v['fecha_venta__month'] = mes_int
                    filtros_c['fecha_compra__month'] = mes_int
                    es_mensual = True
            except ValueError:
                pass

        # 4. Cálculos para Gráfico de Torta (Totales)
        # Usamos float() para asegurar compatibilidad con JSON
        total_v = Venta.objects.filter(**filtros_v).aggregate(t=Sum('monto_total'))['t'] or 0
        total_c = OrdenDeCompra.objects.filter(**filtros_c).aggregate(t=Sum('monto_total'))['t'] or 0

        # 5. Generación de datos para Gráfico de Líneas (Evolución)
        line_data = []
        if es_mensual:
            # Datos por DÍA
            ventas_p = Venta.objects.filter(**filtros_v).annotate(eje=ExtractDay('fecha_venta')).values('eje').annotate(total=Sum('monto_total'))
            compras_p = OrdenDeCompra.objects.filter(**filtros_c).annotate(eje=ExtractDay('fecha_compra')).values('eje').annotate(total=Sum('monto_total'))
            
            for i in range(1, 32):
                v = next((x for x in ventas_p if x['eje'] == i), None)
                c = next((x for x in compras_p if x['eje'] == i), None)
                line_data.append({
                    "name": f"{i}", 
                    "ventas": float(v['total']) if v else 0,
                    "compras": float(c['total']) if c else 0
                })
        else:
            # Datos por MES
            ventas_p = Venta.objects.filter(**filtros_v).annotate(eje=ExtractMonth('fecha_venta')).values('eje').annotate(total=Sum('monto_total'))
            compras_p = OrdenDeCompra.objects.filter(**filtros_c).annotate(eje=ExtractMonth('fecha_compra')).values('eje').annotate(total=Sum('monto_total'))
            
            nombres = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
            for i in range(1, 13):
                v = next((x for x in ventas_p if x['eje'] == i), None)
                c = next((x for x in compras_p if x['eje'] == i), None)
                line_data.append({
                    "name": nombres[i-1], 
                    "ventas": float(v['total']) if v else 0,
                    "compras": float(c['total']) if c else 0
                })

        # 6. Respuesta final estructurada para Recharts
        return Response({
            "pie_data": [
                {"name": "Ventas", "value": float(total_v), "color": "#1e3a8a"},
                {"name": "Compras", "value": float(total_c), "color": "#ef4444"}
            ],
            "line_data": line_data,
            "resumen": {
                "total_ventas": float(total_v),
                "total_compras": float(total_c),
                "balance": float(total_v - total_c)
            }
        })
    @action(detail=False, methods=['get'])
    def productos_top(self, request):
        empresa, _ = get_user_company(request.user, request=request)
        # Obtenemos los 5 productos con más cantidad vendida en total
        top = Venta.objects.filter(empresa=empresa, estado='completada') \
            .values('lineas__producto__nombre') \
            .annotate(total_vendido=Sum('lineas__cantidad')) \
            .order_by('-total_vendido')[:5]
        
        return Response(top)

    @action(detail=False, methods=['get'])
    def stock_critico(self, request):
        empresa, _ = get_user_company(request.user, request=request)
        # Filtramos productos donde el stock actual sea menor o igual al mínimo
        criticos = Producto.objects.filter(
            empresa=empresa,
            estado_activo=True,
            stock_actual__lte=F('stock_minimo')
        ).values('nombre', 'stock_actual', 'stock_minimo')
        
        return Response(criticos)
    @action(detail=False, methods=['get'])
    def home_summary(self, request):
        anio = request.query_params.get('anio', timezone.now().year)
        mes = request.query_params.get('mes', timezone.now().month)
        empresa, _ = get_user_company(request.user, request=request)

        # 1. KPIs principales
        ventas_qs = Venta.objects.filter(empresa=empresa, fecha_venta__year=anio, fecha_venta__month=mes, estado='completada')
        compras_qs = OrdenDeCompra.objects.filter(empresa=empresa, fecha_compra__year=anio, fecha_compra__month=mes, estado='completada')
        
        total_v = ventas_qs.aggregate(t=Sum('monto_total'))['t'] or 0
        count_v = ventas_qs.count()
        total_c = compras_qs.aggregate(t=Sum('monto_total'))['t'] or 0
        count_c = compras_qs.count()

        # 2. Tareas Pendientes (Compras que no están completadas)
        pendientes = OrdenDeCompra.objects.filter(empresa=empresa, estado__in=['pendiente', 'borrador']).count()

        # 3. Datos para Gráfico Comparativo (Ingresos vs Gastos por día)
        chart_data = []
        for i in range(1, 32):
            v_dia = Venta.objects.filter(empresa=empresa, fecha_venta__year=anio, fecha_venta__month=mes, fecha_venta__day=i, estado='completada').aggregate(t=Sum('monto_total'))['t'] or 0
            c_dia = OrdenDeCompra.objects.filter(empresa=empresa, fecha_compra__year=anio, fecha_compra__month=mes, fecha_compra__day=i, estado='completada').aggregate(t=Sum('monto_total'))['t'] or 0
            chart_data.append({"day": i, "ingresos": float(v_dia), "gastos": float(c_dia)})

        return Response({
            "kpis": {
                "ventas_monto": float(total_v),
                "ventas_count": count_v,
                "gastos_monto": float(total_c),
                "gastos_count": count_c,
                "saldo": float(total_v - total_c)
            },
            "chart_data": chart_data,
            "pendientes_count": pendientes
        })

class TareaViewSet(viewsets.ModelViewSet):
    serializer_class = TareaSerializer
    # Queryset base para evitar AssertionError
    queryset = Tarea.objects.all()

    def get_queryset(self):
        # Filtro obligatorio por empresa para seguridad multi-tenant
        empresa, _ = get_user_company(self.request.user, request=self.request)
        
        # Ordenamos explícitamente para evitar UnorderedObjectListWarning
        queryset = Tarea.objects.filter(empresa=empresa).order_by('-fecha_creacion')
        
        # Manejo opcional de límite para el Dashboard (optimización)
        limit = self.request.query_params.get('limit', None)
        if limit:
            try:
                queryset = queryset[:int(limit)]
            except ValueError:
                pass
            
        return queryset

    def perform_create(self, serializer):
        # Asignación automática de empresa al crear desde el Dashboard
        empresa, _ = get_user_company(self.request.user, request=self.request)
        serializer.save(empresa=empresa)