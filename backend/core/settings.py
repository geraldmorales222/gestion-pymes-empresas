"""
Django settings for core project.
"""

from pathlib import Path

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent


# Quick-start development settings - unsuitable for production

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = 'django-insecure-hx%kz7ds#(y4cn=c9wt$8n=a78r=anmw7sg&v(e5tck*r4t4+k'

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = True

ALLOWED_HOSTS = ['127.0.0.1', 'localhost', '*']


# Application definition

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'django_filters',

    # Mis Apps:
    'rest_framework',  # // Necesario para crear APIs.
    'rest_framework.authtoken', # 🛑 Necesario para el Login por Tokens
    'materiaprima',  # // Tu aplicación principal.
    'inventario',  # // Se agregará más adelante.
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'core.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'core.wsgi.application'


# ----------------------------------------------------------------------------------
# 🛑 BASE DE DATOS PARA PRUEBA DE AUTENTICACIÓN (SQLite 3)
# ----------------------------------------------------------------------------------
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': 'gestion_db',
        'USER': 'django_user',
        'PASSWORD': 'bear_sistema',
        'HOST': 'localhost',
        'PORT': '5432',
        
        # 🛑 SOLUCIÓN AL ERROR DE CODIFICACIÓN (UnicodeDecodeError)
        'OPTIONS': {
            'client_encoding': 'utf8', 
        }
    }
}
# ----------------------------------------------------------------------------------


# Password validation
# https://docs.djangoproject.com/en/6.0/ref/settings/#auth-password-validators

AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]


# Internationalization

LANGUAGE_CODE = 'en-us'

TIME_ZONE = 'UTC'

USE_I18N = True

USE_TZ = True


# Static files

STATIC_URL = 'static/'


# ----------------------------------------------------------------------------------
# 🔑 CONFIGURACIÓN DE DJANGO REST FRAMEWORK (DRF) Y AUTENTICACIÓN
# ----------------------------------------------------------------------------------
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        # 1. Tu autenticador personalizado (Prioridad para Front-end)
        'materiaprima.authentication.UsuarioEmpresaAuthentication', 
        
        # 2. Sesión (Para Django Admin y entorno local)
        'rest_framework.authentication.SessionAuthentication',
        
        # 3. Token estándar (Legacy/Fallback)
        'rest_framework.authentication.TokenAuthentication', 
    ],
    
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    
    # 🛑 ESCALABILIDAD: PAGINACIÓN GLOBAL 🛑
    # Evita que 500 empresas descarguen miles de registros simultáneamente
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 50, # Reducido a 50 para optimizar el tiempo de respuesta y consumo de RAM
    
    # FILTRADO DINÁMICO
    'DEFAULT_FILTER_BACKENDS': [
        'django_filters.rest_framework.DjangoFilterBackend',
        'rest_framework.filters.SearchFilter', # Añadido para habilitar búsquedas rápidas en el backend
        'rest_framework.filters.OrderingFilter', # Añadido para ordenamiento eficiente
    ],
}

# 🛑 CRÍTICO: Aseguramos el uso del backend de Django para 'authenticate'
AUTHENTICATION_BACKENDS = [
    'django.contrib.auth.backends.ModelBackend', 
]
# ----------------------------------------------------------------------------------