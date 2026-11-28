
import joblib
import pandas as pd

from fastapi import FastAPI
from pydantic import BaseModel

# Cargar los modelos entrenados
modelo_combustible = joblib.load(
    "/content/drive/MyDrive/vehiculos/Models/modelo_combustible.pkl"
)

modelo_rendimiento = joblib.load(
    "/content/drive/MyDrive/vehiculos/Models/modelo_rendimiento.pkl"
)

# Crear la aplicación
app = FastAPI(
    title="Vehicle Explorer API",
    description="API para consultar información y estimaciones de vehículos",
    version="1.0.0"
)

# Definir los datos que recibirá la API
class Vehiculo(BaseModel):
    marca: str
    modelo: str
    anio: int


# Ruta principal
@app.get("/")
def inicio():
    return {
        "mensaje": "Bienvenido a Vehicle Explorer API",
        "estado": "API funcionando correctamente"
    }


# Ruta para consultar vehículos
@app.post("/consultar")
def consultar_vehiculo(vehiculo: Vehiculo):

    # Preparar los datos para los modelos
    datos = pd.DataFrame({
        "Make": [vehiculo.marca],
        "Model": [vehiculo.modelo],
        "Year": [vehiculo.anio]
    })

    # Predecir tipo de combustible
    combustible = modelo_combustible.predict(datos)[0]

    # Predecir rendimiento
    rendimiento = modelo_rendimiento.predict(datos)[0]

    # Construir respuesta
    return {
        "vehiculo": f"{vehiculo.marca} {vehiculo.modelo} {vehiculo.anio}",
        "tipo_combustible_estimado": combustible,
        "rendimiento_ciudad_estimado": round(float(rendimiento), 2),
        "unidad": "km/L",
        "fuente_rendimiento": "Predicción de Machine Learning"
    }
