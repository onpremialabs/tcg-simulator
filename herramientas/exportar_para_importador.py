#!/usr/bin/env python3
"""Traduce `cartas/plantilla_cartas.xlsx` al formato nativo del importador.

La plantilla de curación usa encabezados verbosos y columnas extra (ilustrador,
edición, número, rareza) que el importador ignora. Aunque el importador ya
acepta esos encabezados directamente (ver `ALIAS_ENCABEZADOS`), este exportador
produce un `.xlsx` mínimo y "canónico" con exactamente las ocho columnas que el
importador consume: `nombre, tipo, coste, fuerza, raza, habilidad, descripcion,
imagen`. Útil para compartir o versionar un archivo desacoplado de la plantilla.

Uso::

    python herramientas/exportar_para_importador.py
    python herramientas/exportar_para_importador.py <plantilla.xlsx> <salida.xlsx>
"""

from __future__ import annotations

import sys
from pathlib import Path

from openpyxl import Workbook, load_workbook

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))

from criatures_tcg.importador import ALIAS_ENCABEZADOS  # noqa: E402

CARPETA_CARTAS = BASE_DIR / "cartas"
PLANTILLA = CARPETA_CARTAS / "plantilla_cartas.xlsx"
SALIDA = CARPETA_CARTAS / "cartas_importador.xlsx"

# Columnas que el importador consume, en orden.
COLUMNAS_IMPORTADOR = [
    "nombre", "tipo", "coste", "fuerza", "raza", "habilidad", "descripcion", "imagen",
]


def _leer_filas(plantilla: Path) -> list[dict]:
    libro = load_workbook(plantilla, read_only=True, data_only=True)
    hoja = libro.active
    filas = hoja.iter_rows(values_only=True)
    crudos = [str(c).strip().lower() if c is not None else "" for c in next(filas)]
    # Traduce cada encabezado verboso a su clave del importador.
    claves = [ALIAS_ENCABEZADOS.get(c, c) for c in crudos]
    resultado = []
    for valores in filas:
        if valores is None or all(v is None for v in valores):
            continue
        resultado.append({claves[i]: valores[i]
                          for i in range(min(len(claves), len(valores)))})
    libro.close()
    return resultado


def exportar(plantilla: Path = PLANTILLA, salida: Path = SALIDA) -> Path:
    """Escribe un `.xlsx` con solo las columnas del importador."""
    salida = Path(salida)
    salida.parent.mkdir(parents=True, exist_ok=True)

    libro = Workbook()
    hoja = libro.active
    hoja.title = "Cartas"
    hoja.append(COLUMNAS_IMPORTADOR)

    for fila in _leer_filas(Path(plantilla)):
        hoja.append([("" if fila.get(col) is None else str(fila.get(col)).strip())
                     for col in COLUMNAS_IMPORTADOR])

    libro.save(salida)
    return salida


def main(argv: list[str] | None = None) -> int:
    argv = list(sys.argv[1:] if argv is None else argv)
    plantilla = Path(argv[0]) if len(argv) >= 1 else PLANTILLA
    salida = Path(argv[1]) if len(argv) >= 2 else SALIDA
    if not plantilla.exists():
        print(f"No existe la plantilla: {plantilla}")
        return 1
    destino = exportar(plantilla, salida)
    print(f"Exportado para el importador en {destino}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
