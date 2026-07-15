#!/usr/bin/env python3
"""Escribe `cartas/plantilla_cartas.xlsx` a partir de datos ya estructurados.

Este módulo es deliberadamente "tonto": no lee imágenes ni usa OCR. Recibe una
lista de cartas ya parseadas (por ejemplo, por el skill `/parsear-cartas`, que
lee las imágenes con visión) y vuelca esos datos en la planilla Excel.

La separación es intencional:

* La parte inteligente (leer texto estilizado sobre ilustraciones, en vertical,
  con tipografías decorativas) la hace un agente con visión, no Tesseract.
* La parte determinista y testeable (dar formato a un `.xlsx`) vive aquí.

Uso desde línea de comandos::

    python herramientas/escribir_plantilla.py datos_cartas.json
    cat datos_cartas.json | python herramientas/escribir_plantilla.py -

El JSON de entrada es una lista de objetos con estas claves (todas opcionales
salvo `archivo`); las que falten quedan en blanco::

    [
      {
        "archivo": "VK 001 - 220.jpg",
        "nombre": "Demonios del Norte",
        "tipo": "Talismán",
        "coste": "2",
        "fuerza": "",
        "raza": "",
        "habilidad": "Única, exhumar. ...",
        "descripcion": "Temerarios azotan los gélidos parajes...",
        "ilustrador": "Trejoe",
        "edicion": "VK",
        "numero": "1/220",
        "rareza": "UR"
      }
    ]
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Font

BASE_DIR = Path(__file__).resolve().parent.parent
CARPETA_CARTAS = BASE_DIR / "cartas"
ARCHIVO_SALIDA = CARPETA_CARTAS / "plantilla_cartas.xlsx"

# (encabezado visible en la planilla, clave en el JSON de entrada)
CAMPOS = [
    ("Nombre de Archivo (Índice)", "archivo"),
    ("Nombre de la Carta", "nombre"),
    ("Tipo", "tipo"),
    ("Coste", "coste"),
    ("Fuerza", "fuerza"),
    ("Raza", "raza"),
    ("Habilidad", "habilidad"),
    ("Descripción (Texto de ambientación / Flavor Text)", "descripcion"),
    ("Ilustrador", "ilustrador"),
    ("Edición", "edicion"),
    ("Número de Carta", "numero"),
    ("Frecuencia / Rareza", "rareza"),
]

COLUMNAS = [encabezado for encabezado, _ in CAMPOS]

# Ancho de columna aproximado para que la planilla sea legible al abrirla.
ANCHOS = {
    "Nombre de Archivo (Índice)": 22,
    "Nombre de la Carta": 24,
    "Tipo": 12,
    "Coste": 8,
    "Fuerza": 8,
    "Raza": 14,
    "Habilidad": 60,
    "Descripción (Texto de ambientación / Flavor Text)": 45,
    "Ilustrador": 18,
    "Edición": 10,
    "Número de Carta": 14,
    "Frecuencia / Rareza": 16,
}


def _celda(valor) -> str:
    """Normaliza un valor a texto limpio para la celda."""
    if valor is None:
        return ""
    return str(valor).strip()


def fila_desde_carta(carta: dict) -> list[str]:
    """Convierte un diccionario de carta en una fila ordenada según COLUMNAS."""
    return [_celda(carta.get(clave)) for _, clave in CAMPOS]


def escribir_plantilla(cartas: list[dict], salida: Path = ARCHIVO_SALIDA) -> Path:
    """Regenera por completo la planilla Excel con las cartas indicadas.

    Reescribe el archivo desde cero: la lista `cartas` es la fuente de verdad.
    """
    salida = Path(salida)
    salida.parent.mkdir(parents=True, exist_ok=True)

    libro = Workbook()
    hoja = libro.active
    hoja.title = "Cartas"
    hoja.append(COLUMNAS)

    for carta in cartas:
        hoja.append(fila_desde_carta(carta))

    # Encabezado en negrita y anchos legibles.
    for celda in hoja[1]:
        celda.font = Font(bold=True)
    for indice, (encabezado, _) in enumerate(CAMPOS, start=1):
        hoja.column_dimensions[hoja.cell(row=1, column=indice).column_letter].width = (
            ANCHOS.get(encabezado, 15)
        )
    hoja.freeze_panes = "A2"

    libro.save(salida)
    return salida


def _cargar_json(origen: str) -> list[dict]:
    if origen == "-":
        contenido = sys.stdin.read()
    else:
        contenido = Path(origen).read_text(encoding="utf-8")
    datos = json.loads(contenido)
    if not isinstance(datos, list):
        raise ValueError("el JSON debe ser una lista de cartas")
    return datos


def main(argv: list[str] | None = None) -> int:
    argv = list(sys.argv[1:] if argv is None else argv)
    if not argv:
        print(__doc__)
        return 2
    cartas = _cargar_json(argv[0])
    salida = escribir_plantilla(cartas)
    print(f"Plantilla generada en {salida} ({len(cartas)} cartas)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
