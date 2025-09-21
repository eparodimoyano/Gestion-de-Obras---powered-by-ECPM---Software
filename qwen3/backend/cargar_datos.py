# backend/cargar_datos.py
from sqlalchemy.orm import Session
from database import SessionLocal, engine
import models
import json
import os

# Importar modelos
from models import Obra, Avance, Ampliacion

# Crear las tablas si no existen
models.Base.metadata.create_all(bind=engine)

def cargar_datos():
    db = SessionLocal()

    # Construye la ruta correctamente
    current_dir = os.path.dirname(__file__)
    json_path = os.path.join(current_dir, "..", "frontend", "public", "data", "obras-detalladas.json")

    try:
        with open(json_path, "r", encoding="utf-8") as f:
            obras_data = json.load(f)
    except FileNotFoundError:
        print(f"❌ Error: No se encontró el archivo en: {json_path}")
        print("Verifica que el archivo exista y la ruta sea correcta.")
        exit(1)

    print(f"✅ Cargando {len(obras_data)} obras en la base de datos...")

    for item in obras_data:
        # Eliminar la obra si ya existe (por id_obra)
        obra_existente = db.query(Obra).filter(Obra.id_obra == item["id_obra"]).first()
        if obra_existente:
            db.delete(obra_existente)
            db.commit()

        # Crear nueva obra
        obra = Obra(
            id_obra=item["id_obra"],
            nombre=item["nombre"],
            contratista=item["contratista"],
            barrio=item["barrio"],
            lp_cd=item.get("lp_cd"),
            fecha_inicio=item.get("fecha_inicio"),
            fecha_fin_original=item.get("fecha_fin_original"),
            plazo_obra=item.get("plazo_obra"),
            avance_mensual=item.get("avance_mensual", 0.0),
            avance_acumulado=item.get("avance_acumulado", 0.0),
            fecha_avance=item.get("fecha_avance")
        )
        db.add(obra)
        db.flush()  # Para que las relaciones puedan usar obra.id_obra

        # Cargar avances
        if item.get("avances"):
            for a in item["avances"]:
                avance = Avance(
                    obra_id_obra=item["id_obra"],  # ✅ Relación correcta
                    mes=a["mes"],
                    fecha=a["fecha"],  # ✅ Guardar la fecha (ej: "Abr-25")
                    minima=a["minima"],
                    maxima=a["maxima"],
                    esperado=a["esperado"],
                    real=a["real"]
                )
                db.add(avance)

        # Cargar ampliaciones
        for ampliacion in item.get("ampliaciones", []):
            amp = Ampliacion(
                obra_id_obra=item["id_obra"],  # ✅ Relación correcta
                descripcion=ampliacion
            )
            db.add(amp)

        print(f"✅ Obra ID {item['id_obra']} cargada con {len(item.get('avances', []))} avances y {len(item.get('ampliaciones', []))} ampliaciones")

    # Guardar todos los cambios
    try:
        db.commit()
        print("🎉 ¡Todos los datos han sido cargados exitosamente en la base de datos!")
    except Exception as e:
        print(f"❌ Error al guardar en la base de datos: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    cargar_datos()