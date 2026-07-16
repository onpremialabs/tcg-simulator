"""Colección de cartas: las base del juego más las personalizadas del jugador.

Las cartas personalizadas son aliados creados por el jugador con su propio
arte en PNG. Se definen en `cartas_personalizadas/cartas.json` y sus imágenes
viven en esa misma carpeta. Para "subir" una carta basta con copiar el PNG a
la carpeta y crearla desde la interfaz gráfica (o editar el JSON a mano).
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Callable

from . import datos_cartas
from . import habilidades as h
from . import vocabulario
from .cartas import (Aliado, Arma, Carta, Totem, PENDIENTE, TIPO_ALIADO,
                     TIPO_ARMA, TIPO_ORO, TIPO_TALISMAN, TIPO_TOTEM, crear_oro)

CARPETA_PERSONALIZADAS = Path("cartas_personalizadas")
ARCHIVO_PERSONALIZADAS = "cartas.json"
CARPETA_CARTAS = Path("cartas")  # planilla + imágenes del importador
ARCHIVO_IMPORTADAS = "coleccion_importada.json"

# Habilidades que puede llevar una carta personalizada.
PRESETS_HABILIDAD: dict[str, dict] = {
    "ninguna": {"descripcion": "Sin habilidad."},
    "exploradora": {
        "descripcion": "Al entrar, roba 1 carta.",
        "habilidad": lambda: h.Habilidad(
            "Exploración", "Al entrar, roba 1 carta.", h.AL_ENTRAR, h.roba_cartas(1)),
    },
    "sanadora": {
        "descripcion": "Al entrar, recupera 2 cartas de tu cementerio a tu castillo.",
        "habilidad": lambda: h.Habilidad(
            "Sanación", "Al entrar, recupera 2 cartas a tu castillo.",
            h.AL_ENTRAR, h.recupera_castillo(2)),
    },
    "feroz": {
        "descripcion": "Al atacar, gana +1 de fuerza permanente.",
        "habilidad": lambda: h.Habilidad(
            "Ferocidad", "Al atacar, gana +1 de fuerza permanente.",
            h.AL_ATACAR, h.gana_fuerza_propia(1)),
    },
    "espectral": {"descripcion": "No puede ser bloqueada."},
}

_FABRICAS_BASE: dict[str, Callable[[], Carta]] = {
    "Oro": crear_oro,
    "Colo Colo": datos_cartas.crear_colocolo,
    "Chonchón": datos_cartas.crear_chonchon,
    "Pincoya": datos_cartas.crear_pincoya,
    "Alicanto": datos_cartas.crear_alicanto,
    "Fiura": datos_cartas.crear_fiura,
    "Trauco": datos_cartas.crear_trauco,
    "Peuchén": datos_cartas.crear_peuchen,
    "El Cuero": datos_cartas.crear_cuero,
    "Basilisco Chilote": datos_cartas.crear_basilisco,
    "Invunche": datos_cartas.crear_invunche,
    "Camahueto": datos_cartas.crear_camahueto,
    "El Caleuche": datos_cartas.crear_caleuche,
    "Millalobo": datos_cartas.crear_millalobo,
    "Cai-Cai Vilú": datos_cartas.crear_caicai_vilu,
    "Tren-Tren Vilú": datos_cartas.crear_trentren_vilu,
    "Machitún": datos_cartas.crear_machitun,
    "Nguillatún": datos_cartas.crear_nguillatun,
    "Maldición del Kalku": datos_cartas.crear_kalku,
    "Erupción del Villarrica": datos_cartas.crear_erupcion,
    "Bendición de la Pincoya": datos_cartas.crear_bendicion_pincoya,
    "Niebla del Caleuche": datos_cartas.crear_niebla_caleuche,
    "Trafuca": datos_cartas.crear_trafuca,
    "Soplo del Olvido": datos_cartas.crear_soplo_olvido,
    "Lanza de Colihue": datos_cartas.crear_lanza_colihue,
    "Cuchillo de la Machi": datos_cartas.crear_cuchillo_machi,
    "Tótem de la Bestia": datos_cartas.crear_totem_bestia,
    "Altar de los Espíritus": datos_cartas.crear_altar_espiritus,
}


class Coleccion:
    """Todas las cartas disponibles para armar mazos."""

    def __init__(self, carpeta: str | Path = CARPETA_PERSONALIZADAS,
                 carpeta_importadas: str | Path = CARPETA_CARTAS):
        self.carpeta = Path(carpeta)
        self.carpeta_importadas = Path(carpeta_importadas)
        self.personalizadas: dict[str, dict] = {}
        self.importadas: dict[str, dict] = {}
        self._cargar_personalizadas()
        self._cargar_importadas()

    # --- Personalizadas -------------------------------------------------------

    def _ruta_json(self) -> Path:
        return self.carpeta / ARCHIVO_PERSONALIZADAS

    def _cargar_personalizadas(self) -> None:
        ruta = self._ruta_json()
        if not ruta.exists():
            return
        for datos in json.loads(ruta.read_text(encoding="utf-8")):
            nombre = datos.get("nombre", "").strip()
            if nombre and nombre not in _FABRICAS_BASE:
                self.personalizadas[nombre] = datos

    def _guardar_personalizadas(self) -> None:
        self.carpeta.mkdir(parents=True, exist_ok=True)
        self._ruta_json().write_text(
            json.dumps(list(self.personalizadas.values()), indent=2, ensure_ascii=False),
            encoding="utf-8")

    def imagenes_disponibles(self) -> list[Path]:
        """PNGs subidos a la carpeta de cartas personalizadas."""
        if not self.carpeta.exists():
            return []
        return sorted(self.carpeta.glob("*.png"))

    def crear_personalizada(self, nombre: str, coste: int, fuerza: int,
                            habilidad: str = "ninguna",
                            imagen: str | None = None) -> tuple[bool, str]:
        nombre = nombre.strip()
        if not nombre:
            return False, "La carta necesita un nombre."
        if nombre in _FABRICAS_BASE or nombre in self.personalizadas:
            return False, f"Ya existe una carta llamada '{nombre}'."
        if habilidad not in PRESETS_HABILIDAD:
            return False, f"Habilidad desconocida: {habilidad}."
        if not (1 <= coste <= 10 and 1 <= fuerza <= 10):
            return False, "Coste y fuerza deben estar entre 1 y 10."
        self.personalizadas[nombre] = {
            "nombre": nombre,
            "coste": coste,
            "fuerza": fuerza,
            "habilidad": habilidad,
            "imagen": imagen,
        }
        self._guardar_personalizadas()
        return True, f"Carta '{nombre}' creada."

    def eliminar_personalizada(self, nombre: str) -> bool:
        if nombre in self.personalizadas:
            del self.personalizadas[nombre]
            self._guardar_personalizadas()
            return True
        return False

    # --- Importadas (planilla Excel/CSV + imágenes en cartas/) --------------------

    def _ruta_importadas(self) -> Path:
        return self.carpeta_importadas / ARCHIVO_IMPORTADAS

    def _cargar_importadas(self) -> None:
        ruta = self._ruta_importadas()
        if not ruta.exists():
            return
        for datos in json.loads(ruta.read_text(encoding="utf-8")):
            nombre = datos.get("nombre", "").strip()
            if nombre and nombre not in _FABRICAS_BASE:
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
                    texto_reglas=datos.get("texto_reglas") or datos.get("habilidad") or "",
                    estado_jugabilidad=datos.get("estado_jugabilidad") or PENDIENTE)
        if tipo == TIPO_ALIADO:
            return Aliado(**base, fuerza=int(datos.get("fuerza") or 0),
                          raza=datos.get("raza") or None,
                          habilidades=piezas["habilidades"],
                          imbloqueable=piezas["imbloqueable"])
        if tipo == TIPO_ARMA:
            return Arma(**base, bono_fuerza=int(datos.get("fuerza") or 0))
        if tipo == TIPO_TOTEM:
            return Totem(**base, bono_continuo=piezas["bono_continuo"] or {})
        if tipo == TIPO_ORO:
            return Carta(**base)
        return Carta(**base, habilidades=piezas["habilidades"])  # Talismán

    # --- Consulta -----------------------------------------------------------------

    def nombres(self) -> list[str]:
        return list(_FABRICAS_BASE) + list(self.personalizadas) + list(self.importadas)

    def existe(self, nombre: str) -> bool:
        return (nombre in _FABRICAS_BASE or nombre in self.personalizadas
                or nombre in self.importadas)

    def palabras_clave_de(self, nombre: str) -> set:
        """Palabras clave de una carta (para límites de mazo). Vacío si no existe."""
        if not self.existe(nombre):
            return set()
        return set(self.crear_carta(nombre).palabras_clave)

    def crear_carta(self, nombre: str) -> Carta:
        if nombre in _FABRICAS_BASE:
            return _FABRICAS_BASE[nombre]()
        if nombre in self.importadas:
            return self._crear_importada(self.importadas[nombre])
        datos = self.personalizadas[nombre]
        preset = PRESETS_HABILIDAD[datos.get("habilidad", "ninguna")]
        habilidades = [preset["habilidad"]()] if "habilidad" in preset else []
        return Aliado(
            nombre=datos["nombre"],
            tipo=TIPO_ALIADO,
            coste=datos["coste"],
            fuerza=datos["fuerza"],
            descripcion=f"Carta personalizada. {preset['descripcion']}",
            habilidades=habilidades,
            imagen=datos.get("imagen"),
            imbloqueable=datos.get("habilidad") == "espectral",
        )
