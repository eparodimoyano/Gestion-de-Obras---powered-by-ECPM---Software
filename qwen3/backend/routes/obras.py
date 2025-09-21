# backend/routes/obras.py
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from database import SessionLocal
from models import Obra
import os
from pathlib import Path

router = APIRouter(prefix="/api/obras", tags=["obras"])

# Directorio de subidas
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Función para convertir obra a dict
def obra_a_dict(obra):
    return {
        "id_obra": obra.id_obra,
        "nombre": obra.nombre,
        "contratista": obra.contratista,
        "barrio": obra.barrio,
        "lp_cd": obra.lp_cd if obra.lp_cd else "Sin LP/CD",
        "fecha_inicio": obra.fecha_inicio,
        "fecha_fin_original": obra.fecha_fin_original,
        "plazo_obra": obra.plazo_obra,
        "avance_mensual": float(obra.avance_mensual) if obra.avance_mensual is not None else 0.0,
        "avance_acumulado": float(obra.avance_acumulado) if obra.avance_acumulado is not None else 0.0,
        "fecha_avance": obra.fecha_avance,
        "avances": [
            {
                "mes": a.mes,
                "fecha": a.fecha,
                "minima": round(a.minima, 4),
                "maxima": round(a.maxima, 4),
                "esperado": round(a.esperado, 4),
                "real": round(a.real, 4)
            }
            for a in obra.avances
        ] if obra.avances else [],
        "ampliaciones": [amp.descripcion for amp in obra.ampliaciones] if obra.ampliaciones else []
    }

@router.get("/")
def listar_obras(db: Session = Depends(get_db)):
    obras = db.query(Obra).all()
    return [obra_a_dict(o) for o in obras]

@router.get("/{id_obra}")
def obtener_obra(id_obra: str, db: Session = Depends(get_db)):
    obra = db.query(Obra).filter(Obra.id_obra == id_obra).first()
    if not obra:
        raise HTTPException(status_code=404, detail="Obra no encontrada")
    return obra_a_dict(obra)

@router.get("/uploads/list/{id_obra}")
def listar_archivos(id_obra: str):
    """
    Lista todos los archivos subidos para una obra específica.
    """
    files = []
    if not UPLOAD_DIR.exists():
        return files

    for f in os.listdir(UPLOAD_DIR):
        if f.startswith(f"{id_obra}_"):
            filepath = UPLOAD_DIR / f
            files.append({
                "name": f,
                "url": f"/api/obras/uploads/{f}",
                "size": os.path.getsize(filepath)
            })
    return files

@router.post("/{id_obra}/upload")
async def upload_archivo(id_obra: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    """
    Sube un archivo (PDF, imagen, etc.) y lo asocia a una obra.
    """
    # Verificar que la obra exista
    obra = db.query(Obra).filter(Obra.id_obra == id_obra).first()
    if not obra:
        raise HTTPException(status_code=404, detail="Obra no encontrada")

    # Limpiar nombre del archivo
    filename = f"{id_obra}_{file.filename.replace(' ', '_')}"
    filepath = UPLOAD_DIR / filename

    # Guardar archivo
    try:
        contents = await file.read()
        with open(filepath, "wb") as f:
            f.write(contents)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error al guardar el archivo: {str(e)}")

    return {
        "filename": filename,
        "url": f"/api/obras/uploads/{filename}",
        "size": len(contents),
        "message": "Archivo subido con éxito"
    }