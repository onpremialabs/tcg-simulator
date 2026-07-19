"""Importador de cartas: planilla Excel/CSV + imágenes PNG/JPG en `cartas/`.

Flujo de trabajo del usuario:
1. Copia sus imágenes (PNG o JPG) a la carpeta `cartas/`.
2. Mantiene ahí una planilla (`.xlsx` o `.csv`) con una fila por carta y
   encabezados: nombre, tipo, coste, fuerza, raza, habilidad, descripcion,
   imagen (todas por nombre de columna; el orden no importa). También se
   aceptan los encabezados verbosos de la plantilla de curación que genera el
   skill `/parsear-cartas` (ver ALIAS_ENCABEZADOS).
3. Ejecuta `python -m criatures_tcg.importador` (o con la carpeta como
   argumento). Las cartas quedan en la colección, listas para los mazos.

Mapeo de imágenes: si la fila trae columna `imagen`, se usa ese archivo; si
no, se busca un archivo cuyo nombre normalizado coincida con el nombre de la
carta ("El Trauco Negro" → `el-trauco-negro.png` / `El Trauco Negro.jpg`).

La importación es idempotente: reimportar actualiza por nombre, sin duplicar.
"""

from __future__ import annotations

import csv
import sys
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path

from .cartas import (JUGABLE, PARCIAL, PENDIENTE, TIPO_ALIADO, TIPO_ARMA, TIPO_ORO,
                     TIPO_TALISMAN, TIPO_TOTEM)
from .coleccion import CARPETA_CARTAS, Coleccion
from .vocabulario import parsear_tolerante

TIPOS_VALIDOS = {t.lower(): t for t in
                 (TIPO_ALIADO, TIPO_TALISMAN, TIPO_ARMA, TIPO_TOTEM, TIPO_ORO)}
# También sin tilde, para planillas escritas rápido.
TIPOS_VALIDOS.update({"talisman": TIPO_TALISMAN, "totem": TIPO_TOTEM})

EXTENSIONES_IMAGEN = {".png", ".jpg", ".jpeg"}

# La plantilla de curación (`herramientas/escribir_plantilla.py`, skill
# `/parsear-cartas`) usa encabezados verbosos en español. Aquí los traducimos a
# las claves simples que espera el importador, para poder importar esa planilla
# directamente. El formato simple (nombre, tipo, coste...) sigue funcionando: los
# encabezados no listados se dejan tal cual.
ALIAS_ENCABEZADOS = {
    "nombre de archivo (índice)": "imagen",
    "nombre de la carta": "nombre",
    "descripción (texto de ambientación / flavor text)": "descripcion",
}


def normalizar(texto: str) -> str:
    """'El Trauco Negro' → 'el-trauco-negro' (para casar con nombres de archivo)."""
    sin_tildes = unicodedata.normalize("NFKD", str(texto))
    sin_tildes = "".join(c for c in sin_tildes if not unicodedata.combining(c))
    limpio = "".join(c if c.isalnum() else "-" for c in sin_tildes.lower())
    while "--" in limpio:
        limpio = limpio.replace("--", "-")
    return limpio.strip("-")


@dataclass
class Reporte:
    creadas: list = field(default_factory=list)
    actualizadas: list = field(default_factory=list)
    rechazadas: list = field(default_factory=list)   # (fila, nombre, motivo)
    sin_imagen: list = field(default_factory=list)
    imagenes_huerfanas: list = field(default_factory=list)

    @property
    def exito(self) -> bool:
        return not self.rechazadas

    def resumen(self) -> str:
        lineas = [f"Cartas creadas: {len(self.creadas)} | actualizadas: "
                  f"{len(self.actualizadas)} | rechazadas: {len(self.rechazadas)}"]
        for fila, nombre, motivo in self.rechazadas:
            lineas.append(f"  - fila {fila} ({nombre or 'sin nombre'}): {motivo}")
        if self.sin_imagen:
            lineas.append(f"Sin imagen (usarán el arte por defecto): {', '.join(self.sin_imagen)}")
        if self.imagenes_huerfanas:
            lineas.append(f"Imágenes sin carta en la planilla: {', '.join(self.imagenes_huerfanas)}")
        return "\n".join(lineas)


def _leer_planilla(ruta: Path) -> list[dict]:
    """Lee filas como diccionarios {encabezado: valor} desde .csv o .xlsx."""
    if ruta.suffix.lower() == ".csv":
        with open(ruta, newline="", encoding="utf-8-sig") as archivo:
            return [dict(fila) for fila in csv.DictReader(archivo)]
    if ruta.suffix.lower() == ".xlsx":
        import openpyxl
        libro = openpyxl.load_workbook(ruta, read_only=True, data_only=True)
        hoja = libro.active
        filas = hoja.iter_rows(values_only=True)
        encabezados = [str(c).strip().lower() if c is not None else "" for c in next(filas)]
        resultado = []
        for valores in filas:
            if valores is None or all(v is None for v in valores):
                continue
            resultado.append({encabezados[i]: valores[i]
                              for i in range(min(len(encabezados), len(valores)))})
        libro.close()
        return resultado
    raise ValueError(f"Formato de planilla no soportado: {ruta.name}")


def _buscar_planilla(carpeta: Path) -> Path | None:
    for patron in ("*.xlsx", "*.csv"):
        candidatas = sorted(carpeta.glob(patron))
        if candidatas:
            return candidatas[0]
    return None


def _validar_fila(fila: dict, numero: int, vistos: set) -> tuple[dict | None, str]:
    datos = {}
    for clave, valor in fila.items():
        if not clave:
            continue
        normalizada = str(clave).strip().lower()
        datos[ALIAS_ENCABEZADOS.get(normalizada, normalizada)] = valor
    nombre = str(datos.get("nombre") or "").strip()
    if not nombre:
        return None, "falta el nombre"
    if nombre in vistos:
        return None, "nombre repetido en la planilla"
    tipo_crudo = str(datos.get("tipo") or "").strip().lower()
    tipo = TIPOS_VALIDOS.get(tipo_crudo)
    if tipo is None:
        return None, f"tipo inválido '{datos.get('tipo')}' (usa Aliado, Talismán, Arma, Tótem u Oro)"

    def entero(clave, defecto=0):
        valor = datos.get(clave)
        if valor is None or str(valor).strip() == "":
            return defecto
        return int(float(valor))

    try:
        coste = entero("coste")
        fuerza = entero("fuerza", defecto=0)
    except (TypeError, ValueError):
        return None, "coste/fuerza deben ser números"
    if not (0 <= coste <= 15):
        return None, f"coste fuera de rango: {coste}"
    # En MyL solo los Aliados llevan fuerza (y puede ser 0). Armas, Talismanes,
    # Tótems y Oros no tienen fuerza: no se les exige ni se les fabrica.
    if tipo == TIPO_ALIADO and not (0 <= fuerza <= 15):
        return None, "Aliado necesita fuerza entre 0 y 15"
    habilidad = str(datos.get("habilidad") or "").strip() or None
    # Parseo tolerante: el texto de reglas natural aún no soportado NO rechaza la
    # fila; la carta se marca pendiente (o parcial, si sus palabras clave
    # iniciales sí se ejecutan) y conserva su texto (degradación explícita).
    piezas = parsear_tolerante(habilidad)
    estado = {"completo": JUGABLE, "parcial": PARCIAL}.get(
        piezas["soporte"], PENDIENTE)

    return {
        "nombre": nombre,
        "tipo": tipo,
        "coste": coste,
        "fuerza": fuerza,
        "raza": str(datos.get("raza") or "").strip() or None,
        "habilidad": habilidad,
        "texto_reglas": habilidad or "",
        "estado_jugabilidad": estado,
        "descripcion": str(datos.get("descripcion") or "").strip() or None,
        "imagen": str(datos.get("imagen") or "").strip() or None,
    }, ""


def importar(carpeta: str | Path = CARPETA_CARTAS,
             coleccion: Coleccion | None = None) -> Reporte:
    carpeta = Path(carpeta)
    coleccion = coleccion or Coleccion(carpeta_importadas=carpeta)
    reporte = Reporte()

    planilla = _buscar_planilla(carpeta)
    if planilla is None:
        reporte.rechazadas.append((0, "", f"no hay planilla .xlsx ni .csv en {carpeta}/"))
        return reporte

    imagenes = {normalizar(ruta.stem): ruta for ruta in sorted(carpeta.iterdir())
                if ruta.suffix.lower() in EXTENSIONES_IMAGEN}
    imagenes_usadas: set[str] = set()
    vistos: set[str] = set()

    for numero, fila in enumerate(_leer_planilla(planilla), start=2):
        datos, motivo = _validar_fila(fila, numero, vistos)
        if datos is None:
            nombre = str((fila.get("nombre") or fila.get("Nombre") or "")).strip()
            reporte.rechazadas.append((numero, nombre, motivo))
            continue
        vistos.add(datos["nombre"])

        # Colisión con la carta base Oro: el recurso del juego no se sobreescribe.
        if datos["nombre"] not in coleccion.importadas and coleccion.existe(datos["nombre"]):
            reporte.rechazadas.append(
                (numero, datos["nombre"], "colisiona con la carta base 'Oro'"))
            continue

        # Mapeo de imagen: columna explícita o coincidencia por nombre de archivo.
        clave_imagen = None
        if datos["imagen"]:
            clave_imagen = normalizar(Path(datos["imagen"]).stem)
        elif normalizar(datos["nombre"]) in imagenes:
            clave_imagen = normalizar(datos["nombre"])
        if clave_imagen and clave_imagen in imagenes:
            datos["imagen"] = str(imagenes[clave_imagen])
            imagenes_usadas.add(clave_imagen)
        else:
            datos["imagen"] = None
            reporte.sin_imagen.append(datos["nombre"])

        if coleccion.registrar_importada(datos):
            reporte.creadas.append(datos["nombre"])
        else:
            reporte.actualizadas.append(datos["nombre"])

    reporte.imagenes_huerfanas = [imagenes[c].name for c in sorted(set(imagenes) - imagenes_usadas)]
    return reporte


def main() -> int:
    carpeta = sys.argv[1] if len(sys.argv) > 1 else str(CARPETA_CARTAS)
    reporte = importar(carpeta)
    print(reporte.resumen())
    return 0 if reporte.exito else 1


if __name__ == "__main__":
    sys.exit(main())
