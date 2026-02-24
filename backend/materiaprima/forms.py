# materiaprima/forms.py
from django import forms
from .models import Empresa

class EmpresaAdminForm(forms.ModelForm):
    # Campo virtual para la nueva contraseña (editable)
    password_empresa_raw = forms.CharField(
        label='Nueva Contraseña de Login',
        required=False,
        widget=forms.PasswordInput(render_value=False)
    )

    class Meta:
        model = Empresa
        # Incluimos todos los campos del modelo MÁS el campo virtual
        fields = (
            'nombre_empresa', 'rut', 'nivel_suscripcion', 'esta_activa', 
            'email_empresa', 'password_empresa', 'password_empresa_raw'
        )
        # Hacemos que el campo 'password_empresa' del modelo sea de solo lectura
        # para que el formulario no lo muestre como editable
        widgets = {
            'password_empresa': forms.TextInput(attrs={'readonly': 'readonly'})
        }