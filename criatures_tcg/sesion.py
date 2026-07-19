"""Contexto de juego: liga una `DefinicionJuego` con sus datos persistentes.

Cada juego guarda sus mazos y su perfil por separado en
`datos_juego/<id>/`, para que dos juegos convivan sin mezclar datos. Los
archivos históricos de la raíz (`mazos.json`, `perfil.json`) migran una sola
vez al juego por defecto (Mitos del Sur) en la primera carga.
"""

from __future__ import annotations

import shutil
from pathlib import Path

from .coleccion import Coleccion
from .definicion_juego import MITOS_DEL_SUR, DefinicionJuego
from .importador import importar
from .mazos import GestorMazos

CARPETA_DATOS = Path("datos_juego")


def carpeta_datos(definicion: DefinicionJuego) -> Path:
    return CARPETA_DATOS / definicion.id


def _migrar_legado(definicion: DefinicionJuego, destino: Path) -> None:
    """Mueve mazos.json / perfil.json de la raíz al juego por defecto, una vez."""
    if definicion.id != MITOS_DEL_SUR.id:
        return
    destino.mkdir(parents=True, exist_ok=True)
    for archivo in ("mazos.json", "perfil.json"):
        legado = Path(archivo)
        nuevo = destino / archivo
        if legado.exists() and not nuevo.exists():
            shutil.copy2(legado, nuevo)


class ContextoJuego:
    """La definición activa más su colección y su gestor de mazos."""

    def __init__(self, definicion: DefinicionJuego):
        self.definicion = definicion
        carpeta = carpeta_datos(definicion)
        _migrar_legado(definicion, carpeta)
        carpeta.mkdir(parents=True, exist_ok=True)

        self.coleccion = Coleccion(definicion=definicion)
        # Regenera la colección importada desde la planilla del juego (idempotente).
        importar(definicion.carpeta_cartas, self.coleccion)

        self.ruta_mazos = carpeta / "mazos.json"
        self.ruta_perfil = carpeta / "perfil.json"
        self.gestor_mazos = GestorMazos(self.ruta_mazos, definicion=definicion)
