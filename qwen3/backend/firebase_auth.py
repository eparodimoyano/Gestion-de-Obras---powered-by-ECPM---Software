# backend/firebase_auth.py
import firebase_admin
from firebase_admin import credentials, auth

# Inicializar Firebase Admin SDK (una sola vez)
try:
    cred = credentials.Certificate("firebase-credentials.json")
    firebase_admin.initialize_app(cred)
    print("✅ Firebase Admin SDK inicializado")
except ValueError as e:
    print("ℹ️ Firebase Admin SDK ya estaba inicializado")
    pass  # Si ya fue inicializado, ignora

# Lista de correos autorizados para registrarse
ALLOWED_EMAILS = []

try:
    with open("allowed_users.txt", "r", encoding="utf-8") as f:
        ALLOWED_EMAILS = [line.strip().lower() for line in f if line.strip()]
    print(f"✅ Cargados {len(ALLOWED_EMAILS)} correos permitidos: {ALLOWED_EMAILS}")
except FileNotFoundError:
    print("❌ No se encontró allowed_users.txt. Usando fallback.")
    ALLOWED_EMAILS = ["eduardo@epcmsoftware.com.ar"]
except Exception as e:
    print(f"❌ Error al leer allowed_users.txt: {e}")
    ALLOWED_EMAILS = ["eduardo@epcmsoftware.com.ar"]

def is_allowed_user(email: str) -> bool:
    """
    Verifica si el email está en la lista de usuarios permitidos.
    """
    email = email.strip().lower()
    if email in ALLOWED_EMAILS:
        print(f"✅ Usuario autorizado: {email}")
        return True
    else:
        print(f"❌ Usuario NO autorizado: {email}")
        return False

def verificar_token(id_token: str):
    try:
        decoded_token = auth.verify_id_token(id_token)
        print("✅ Token verificado:", decoded_token['uid'])
        return decoded_token
    except Exception as e:
        print("❌ Error al verificar token:", str(e))
        return None

async def get_current_user(request):
    from fastapi import HTTPException

    auth_header = request.headers.get("authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="No autorizado: falta el token")

    try:
        token = auth_header.split(" ")[1]
        decoded_token = auth.verify_id_token(token)
        email = decoded_token.get("email")

        if not is_allowed_user(email):
            raise HTTPException(status_code=403, detail="Usuario no autorizado para acceder al sistema")

        return decoded_token
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Token inválido o acceso denegado: {str(e)}")