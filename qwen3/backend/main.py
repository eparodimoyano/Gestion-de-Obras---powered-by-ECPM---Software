# backend/main.py
from fastapi import FastAPI, Request, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware  # ✅ Importado
from firebase_auth import verificar_token
from fastapi.staticfiles import StaticFiles


app = FastAPI(
    title="API - Gestión de Obras",
    description="Backend para el sistema de gestión de obras de EPCM Software",
    version="1.0.0"
)

# Sirve archivos estáticos desde /uploads
app.mount("/api/obras/uploads", StaticFiles(directory="uploads"), name="uploads")

# Configurar CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Incluir rutas
from routes import obras, auth, archivos

app.include_router(obras.router)
app.include_router(auth.router)
app.include_router(archivos.router)

# Función para verificar autenticación
async def get_current_user(request: Request):
    auth_header = request.headers.get("authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="No autorizado")
    token = auth_header.split(" ")[1]
    user = verificar_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="Token inválido")
    return user