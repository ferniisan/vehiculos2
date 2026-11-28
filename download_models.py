import urllib.request
import zipfile
import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# Sustituir por el enlace real de modelos.zip
URL = "https://github.com/ferniisan/vehiculos2/releases/download/v1.0.0/modelos.zip"

ZIP_PATH = os.path.join(BASE_DIR, "modelos.zip")

# Descargar modelos
print("Descargando modelos...")

urllib.request.urlretrieve(URL, ZIP_PATH)

print("Descarga completada.")

# Descomprimir modelos
with zipfile.ZipFile(ZIP_PATH, "r") as zip_ref:
    zip_ref.extractall(BASE_DIR)

print("Modelos descomprimidos.")

# Eliminar ZIP después de descomprimir
os.remove(ZIP_PATH)

print("Preparación de modelos finalizada.")
