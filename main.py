
import joblib
import pandas as pd
from pathlib import Path
from fastapi import FastAPI
from pydantic import BaseModel

# Definir la carpeta donde se encuentra main.py
BASE_DIR = Path(__file__).resolve().parent

# Cargar modelos
modelo_combustible = joblib.load(
    BASE_DIR / "modelo_combustible.pkl"
)

modelo_rendimiento = joblib.load(
    BASE_DIR / "modelo_rendimiento.pkl"
)

app = FastAPI(
    title="Vehicle Explorer API",
    description="API para consultar información y estimaciones de vehículos",
    version="1.0.0"
)

class Vehiculo(BaseModel):
    marca: str
    modelo: str
    anio: int

@app.get("/")
def inicio():
    return {
        "mensaje": "Bienvenido a Vehicle Explorer API",
        "estado": "API funcionando correctamente"
    }

@app.post("/consultar")
def consultar_vehiculo(vehiculo: Vehiculo):

    datos = pd.DataFrame({
        "Make": [vehiculo.marca],
        "Model": [vehiculo.modelo],
        "Year": [vehiculo.anio]
    })

    combustible = modelo_combustible.predict(datos)[0]

    if combustible in ["Gasoline", "Diesel"]:
        rendimiento = modelo_rendimiento.predict(datos)[0]
        rendimiento = round(float(rendimiento), 2)
        unidad = "km/L"
    else:
        rendimiento = None
        unidad = None

    return {
        "vehiculo": f"{vehiculo.marca} {vehiculo.modelo} {vehiculo.anio}",
        "tipo_combustible_estimado": combustible,
        "rendimiento_ciudad_estimado": rendimiento,
        "unidad": unidad,
        "fuente": "Predicción de Machine Learning"
    }
