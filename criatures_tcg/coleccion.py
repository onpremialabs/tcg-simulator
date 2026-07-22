"""Colección de cartas: el Oro base más las cartas importadas del set oficial.

Las cartas se importan desde `cartas/coleccion_importada.json` (generado desde
`cartas/plantilla_cartas.xlsx` con la skill de visión). El Oro es la única carta
no importada: es el recurso base del que dependen el motor y los mazos.
"""

from __future__ import annotations

import json
from pathlib import Path

from . import vocabulario
from .cartas import (Aliado, Arma, Carta, Totem, PENDIENTE, TIPO_ALIADO,
                     TIPO_ARMA, TIPO_ORO, TIPO_TALISMAN, TIPO_TOTEM, crear_oro)
from .definicion_juego import MITOS_DEL_SUR

CARPETA_CARTAS = Path("cartas")  # planilla + imágenes del importador
ARCHIVO_IMPORTADAS = "coleccion_importada.json"

# Nombre por defecto del recurso base (Mitos del Sur). El juego real lo toma
# de su definición; esta constante conserva la compatibilidad histórica.
ORO = MITOS_DEL_SUR.recurso


class Coleccion:
    """Todas las cartas para armar mazos: el recurso base + las importadas.

    La carpeta de cartas y el nombre del recurso los fija la definición del
    juego. Sin definición se usa Mitos del Sur (compatibilidad).
    """

    def __init__(self, carpeta_importadas: str | Path | None = None,
                 definicion=MITOS_DEL_SUR):
        self.definicion = definicion
        self.recurso = definicion.recurso
        if carpeta_importadas is None:
            carpeta_importadas = definicion.carpeta_cartas
        self.carpeta_importadas = Path(carpeta_importadas)
        self.importadas: dict[str, dict] = {}
        self._cargar_importadas()

    # --- Importadas (planilla Excel/CSV + imágenes en cartas/) --------------------

    def _ruta_importadas(self) -> Path:
        return self.carpeta_importadas / ARCHIVO_IMPORTADAS

    def _cargar_importadas(self) -> None:
        ruta = self._ruta_importadas()
        if not ruta.exists():
            return
        for datos in json.loads(ruta.read_text(encoding="utf-8")):
            nombre = datos.get("nombre", "").strip()
            if nombre and nombre != self.recurso:
                self.importadas[nombre] = datos

    def _guardar_importadas(self) -> None:
        self.carpeta_importadas.mkdir(parents=True, exist_ok=True)
        self._ruta_importadas().write_text(
            json.dumps(list(self.importadas.values()), indent=2, ensure_ascii=False),
            encoding="utf-8")

    def registrar_importada(self, datos: dict) -> bool:
        """Crea o actualiza una carta importada. Devuelve True si era nueva."""
        nombre = datos["nombre"]
        # Parseo tolerante: las cartas oficiales con texto de reglas aún no
        # soportado no se rechazan (degradación explícita); conservan su texto.
        vocabulario.parsear_tolerante(datos.get("habilidad"))
        nueva = nombre not in self.importadas
        self.importadas[nombre] = datos
        self._guardar_importadas()
        return nueva

    def _crear_importada(self, datos: dict) -> Carta:
        piezas = vocabulario.parsear_tolerante(datos.get("habilidad"))
        tipo = datos["tipo"]
        descripcion = datos.get("descripcion") or piezas["descripcion"]
        base = dict(nombre=datos["nombre"], tipo=tipo, coste=int(datos.get("coste", 0)),
                    descripcion=descripcion, imagen=datos.get("imagen"),
                    palabras_clave=set(piezas["palabras_clave"]),
                    reduccion_coste=piezas.get("reduccion_coste"),
                    texto_reglas=datos.get("texto_reglas") or datos.get("habilidad") or "",
                    estado_jugabilidad=datos.get("estado_jugabilidad") or PENDIENTE)
        if tipo == TIPO_ALIADO:
            return Aliado(**base, fuerza=int(datos.get("fuerza") or 0),
                          raza=datos.get("raza") or None,
                          habilidades=piezas["habilidades"],
                          imbloqueable=piezas["imbloqueable"])
        # Todos los tipos conservan sus habilidades extraídas (Armas y Tótems
        # también pueden tener efectos "al entrar"/"al jugar" del texto oficial).
        habilidades = piezas["habilidades"]
        if tipo == TIPO_ARMA:
            return Arma(**base, bono_fuerza=int(datos.get("fuerza") or 0),
                        habilidades=habilidades)
        if tipo == TIPO_TOTEM:
            return Totem(**base, bono_continuo=piezas["bono_continuo"] or {},
                         habilidades=habilidades)
        if tipo == TIPO_ORO:
            return Carta(**base, habilidades=habilidades)
        return Carta(**base, habilidades=habilidades)  # Talismán

    # --- Consulta -----------------------------------------------------------------

    def nombres(self) -> list[str]:
        return [self.recurso] + list(self.importadas)

    def existe(self, nombre: str) -> bool:
        return nombre == self.recurso or nombre in self.importadas

    def palabras_clave_de(self, nombre: str) -> set:
        """Palabras clave de una carta (para límites de mazo). Vacío si no existe."""
        if not self.existe(nombre):
            return set()
        return set(self.crear_carta(nombre).palabras_clave)

    def crear_carta(self, nombre: str) -> Carta:
        if nombre == self.recurso:
            return crear_oro(self.recurso)
        if nombre in self.importadas:
            return self._crear_importada(self.importadas[nombre])
        raise KeyError(f"Carta desconocida: {nombre}")
