# scripts/load_data.py
# Carga y procesamiento de datos desde Excel: soporta .xls, .xlsx, .xlsm

import pandas as pd
import numpy as np
import json
import os
from pathlib import Path

# -----------------------------
# 1. Cargar el archivo maestro con todas las obras, Solo filas con algun dato en ID
# -----------------------------
def cargar_obras_maestro():
    try:
        df = pd.read_excel(
            "../data/000 - PLANES Y AMPLIACIONES.xls",
            sheet_name="Hoja1",
            header=3  # Fila 4 del Excel como encabezado
        )

        # Quitar filas completamente vacías
        df = df.dropna(how='all')

        # Filtrar filas que tengan algo en 'id'
        df = df[df['id'].notna()]

        # Normalizar nombres de columnas
        df.columns = [str(col).strip() for col in df.columns]

        # Verificar columnas clave
        columnas_requeridas = [
            'id', 'OBRA', 'EMPRESA', 'BARRIO', 'INICIO', 
            'FINAL', 'PLAZO ORIGINAL', 'AVANCE MENSUAL CONJUNTO', 
            'AVANCE ACUMULADO CONJUNTO', 'FECHA AVANCE', 'Lp'
        ]

        faltantes = [col for col in columnas_requeridas if col not in df.columns]
        if faltantes:
            raise KeyError(f"Faltan columnas: {faltantes}")

        # Seleccionar y limpiar columnas
        df = df[columnas_requeridas].copy()
        df['id'] = df['id'].astype(str).str.strip()
        df['BARRIO'] = df['BARRIO'].astype(str).str.strip().str.upper()

        print(f"✅ Obras maestras cargadas: {len(df)}")
        return df

    except Exception as e:
        print("❌ Error al cargar archivo maestro:", e)
        return pd.DataFrame()

# -----------------------------
# 2. Detectar motor de lectura según extensión
# -----------------------------
def obtener_motor_lectura(ruta):
    ext = Path(ruta).suffix.lower()
    if ext == ".xls":
        return "xlrd"
    elif ext in [".xlsx", ".xlsm"]:
        return "openpyxl"
    else:
        raise ValueError(f"Formato no soportado: {ext}")

# -----------------------------
# 3. Extraer ID desde 'TABLERO CERTIFICADO' -> celda D1
# -----------------------------
def obtener_id_desde_archivo(ruta):
    try:
        engine = obtener_motor_lectura(ruta)
        # Leer solo la fila 1 (índice 0), columna D (índice 3)
        df = pd.read_excel(
            ruta,
            sheet_name="TABLERO CERTIFICADO",
            engine=engine,
            nrows=1,
            header=None
        )
        # Obtener valor de D1 (columna 3, fila 0)
        valor = df.iloc[0, 3]
        
        # Convertir a string y limpiar
        id_str = str(valor).strip()
        
        # Si es 'nan', retornar None
        if id_str.lower() == 'nan':
            print(f"❌ ID no válido (NaN) en {ruta}")
            return None

        # Si es un número con decimal (ej: 1059.0), convertir a entero primero
        try:
            # Intentar convertir a float, luego a int, luego a str
            id_clean = str(int(float(id_str)))
            print(f"✅ ID leído y limpiado: {id_clean} desde {ruta}")
            return id_clean
        except ValueError:
            # Si no es un número, usar como está (por si es un ID alfanumérico)
            print(f"✅ ID alfanumérico detectado: {id_str} desde {ruta}")
            return id_str

    except Exception as e:
        print(f"❌ Error leyendo ID de {ruta}: {e}")
        return None
    
# -----------------------------
# 4. Cargar avances desde 'Comparativa'
# -----------------------------
def cargar_avances_individual(ruta):
    try:
        engine = obtener_motor_lectura(ruta)
        df = pd.read_excel(
            ruta,
            sheet_name="Comparativa",   
            skiprows=7,  # Saltar las primeras 6 filas
            usecols="D:I",  # Solo leer columnas D a H
            header=None  # No usar encabezados automáticos
        )
        # Renombrar columnas para claridad
        df.columns = ['mes', 'fecha_raw', 'minima', 'maxima', 'esperado', 'real']
        avances = []
        for _, row in df.iterrows():
            mes = int(row['mes'])
            fecha_raw = str(row['fecha_raw']).strip()

            if fecha_raw.lower() in ['nan', '', '0', 'none']:
                fecha_str = f"Mes {mes}"
            else:
                try:
                    # Intentar parsear con formatos comunes
                    dt = pd.to_datetime(fecha_raw, format="%b-%y", errors='raise')  # Abr-25
                except:
                    try:
                        dt = pd.to_datetime(fecha_raw, format="%B-%y")  # Abril-25
                    except:
                        try:
                            dt = pd.to_datetime(fecha_raw)  # Si viene como 2025-08-01
                        except:
                            fecha_str = fecha_raw.upper()
                            avances.append({
                                "mes": mes,
                                "fecha": fecha_str,
                                "minima": round(float(row['minima']) / 100, 4),
                                "maxima": round(float(row['maxima']) / 100, 4),
                                "esperado": round(float(row['esperado']) / 100, 4),
                                "real": round(float(row['real']) / 100, 4)
                            })
                            continue

                # Formatear como "Ago-25"
                fecha_str = dt.strftime("%b-%y").capitalize()  # → "Ago-25"
            

            avances.append({
                "mes": mes,
                "fecha": fecha_str,
                "minima": round(float(row['minima']) / 100, 4),
                "maxima": round(float(row['maxima']) / 100, 4),
                "esperado": round(float(row['esperado']) / 100, 4),
                "real": round(float(row['real']) / 100, 4)
            })

        print(f"✅ Avances extraídos: {len(avances)} registros desde {ruta}")
        return avances

    except Exception as e:
        print(f"❌ Error al cargar avances de {ruta}: {e}")
        return []
# -----------------------------
# 5. Cargar ampliaciones desde 'Ampliaciones'
# -----------------------------
def cargar_ampliaciones_individual(ruta):
    try:
        engine = obtener_motor_lectura(ruta)
        df = pd.read_excel(ruta, sheet_name="Ampliaciones", engine=engine, header=None)

        ampliaciones = []
        for cell in df.iloc[:, 2]:  # Columna C
            if pd.notna(cell) and "Ampliacion" in str(cell):
                ampliaciones.append(str(cell))
                if len(ampliaciones) >= 5:
                    break
        return ampliaciones
    except Exception as e:
        print(f"❌ Error al cargar ampliaciones de {ruta}: {e}")
        return []

# -----------------------------
# 6. Procesar todos los archivos de seguimiento
# -----------------------------
def procesar_archivos_individuales():
    obras_data = {}
    carpeta_data = "../data"

    for archivo in os.listdir(carpeta_data):
        if archivo.startswith("Certificados y Comparativa") and archivo.endswith((".xls", ".xlsx", ".xlsm")):
            ruta = os.path.join(carpeta_data, archivo)
            id_obra = obtener_id_desde_archivo(ruta)

            if id_obra:
                # Convertir ID a string limpio (ej: 1059.0 → 1059)
                id_obra = str(id_obra).split('.')[0]
                avances = cargar_avances_individual(ruta)
                ampliaciones = cargar_ampliaciones_individual(ruta)

                obras_data[id_obra] = {
                    "avances": avances,
                    "ampliaciones": ampliaciones
                }
                print(f"✅ Procesado: Obra ID {id_obra} desde {archivo}")
            else:
                print(f"⚠️ No se encontró ID en {archivo}")

    return obras_data

# -----------------------------
# 7. Integrar todo y guardar JSON
# -----------------------------

def generar_json_final():
    df_obras = cargar_obras_maestro()
    if df_obras.empty:
        print("❌ No se pudo cargar el archivo maestro. Abortando.")
        return

    datos_detalle = procesar_archivos_individuales()

    obras_json = []
    for _, row in df_obras.iterrows():
        id_obra = str(row['id']).split('.')[0]

        # Limpiar valores NaN y convertir a tipo seguro
        def safe_value(val, default="No asignado"):
            if pd.isna(val):
                return default
            return val

        obra = {
            "id_obra": id_obra,
            "nombre": safe_value(row['OBRA'], default="Nombre no disponible"),
            "contratista": safe_value(row['EMPRESA'], default="Contratista no disponible"),
            "lp_cd": safe_value(row['Lp'], default="Sin LP/CD"),
            "barrio": safe_value(row['BARRIO'], default="Barrio no asignado"),
            "fecha_inicio": str(safe_value(row['INICIO'], default=""))[:10] if not pd.isna(row['INICIO']) else None,
            "fecha_fin_original": str(safe_value(row['FINAL'], default=""))[:10] if not pd.isna(row['FINAL']) else None,
            "plazo_obra": str(safe_value(row['PLAZO ORIGINAL'], default="")) if not pd.isna(row['PLAZO ORIGINAL']) else None,
            "avance_mensual": float(row['AVANCE MENSUAL CONJUNTO']) if not pd.isna(row['AVANCE MENSUAL CONJUNTO']) else 0.0,
            "avance_acumulado": float(row['AVANCE ACUMULADO CONJUNTO']) if not pd.isna(row['AVANCE ACUMULADO CONJUNTO']) else 0.0,
            "fecha_avance": str(safe_value(row['FECHA AVANCE'], default="")) if not pd.isna(row['FECHA AVANCE']) else None,
            "avances": datos_detalle.get(id_obra, {}).get("avances", []),
            "ampliaciones": datos_detalle.get(id_obra, {}).get("ampliaciones", [])
        }
        obras_json.append(obra)

    # Crear carpeta si no existe
    os.makedirs('../frontend/public/data', exist_ok=True)

    # Guardar en JSON (sin ensure_ascii para caracteres especiales)
    with open('../frontend/public/data/obras-detalladas.json', 'w', encoding='utf-8') as f:
        json.dump(obras_json, f, indent=2, ensure_ascii=False, default=str)

    print(f"\n📁 Datos de {len(obras_json)} obras guardados en /frontend/public/data/obras-detalladas.json")
# -----------------------------
# 8. Ejecutar
# -----------------------------
if __name__ == "__main__":
    generar_json_final()