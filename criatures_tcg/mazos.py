"""Construcción y persistencia de mazos.

Un mazo se guarda como un conteo {nombre de carta: copias} en `mazos.json`.
El tamaño exacto y el máximo de copias los fija la definición del juego (en
Mitos del Sur: 50 cartas, 3 copias; el recurso es libre).
"""

from __future__ import annotations

import json
from pathlib import Path

from .cartas import Carta
from .coleccion import Coleccion
from .definicion_juego import MITOS_DEL_SUR

# Valores por defecto (compatibilidad). El juego real los lee de su definición.
TAMANO_MAZO = MITOS_DEL_SUR.tamano_mazo
COPIAS_MAXIMAS = MITOS_DEL_SUR.copias_maximas
RUTA_MAZOS = "mazos.json"


def limite_copias(nombre: str, coleccion: Coleccion, definicion=MITOS_DEL_SUR) -> int | None:
    """Máximo de copias permitido en el mazo. None = sin límite.

    'mercenario' (y el recurso base) son libres; 'unica' permite una sola
    copia; el resto usa el tope de copias de la definición del juego.
    """
    if nombre == definicion.recurso:
        return None
    palabras = coleccion.palabras_clave_de(nombre)
    if "mercenario" in palabras:
        return None
    if "unica" in palabras:
        return 1
    return definicion.copias_maximas


def validar(conteo: dict[str, int], coleccion: Coleccion,
            definicion=MITOS_DEL_SUR) -> tuple[bool, str]:
    total = sum(conteo.values())
    if total != definicion.tamano_mazo:
        return False, f"El mazo debe tener {definicion.tamano_mazo} cartas (tiene {total})."
    for nombre, copias in conteo.items():
        if not coleccion.existe(nombre):
            return False, f"Carta desconocida: {nombre}."
        if copias < 1:
            return False, f"Copias inválidas de {nombre}."
        tope = limite_copias(nombre, coleccion, definicion)
        if tope is not None and copias > tope:
            unidad = "copia" if tope == 1 else "copias"
            return False, f"Máximo {tope} {unidad} de '{nombre}' (tiene {copias})."
    return True, "Mazo válido."


def construir(conteo: dict[str, int], coleccion: Coleccion) -> list[Carta]:
    mazo: list[Carta] = []
    for nombre, copias in conteo.items():
        for _ in range(copias):
            mazo.append(coleccion.crear_carta(nombre))
    return mazo


class GestorMazos:
    def __init__(self, ruta: str | Path = RUTA_MAZOS, definicion=MITOS_DEL_SUR):
        self.ruta = Path(ruta)
        self.definicion = definicion
        self.mazos: dict[str, dict[str, int]] = {}
        self._cargar()

    def _cargar(self) -> None:
        if not self.ruta.exists():
            return
        datos = json.loads(self.ruta.read_text(encoding="utf-8"))
        for nombre, conteo in datos.items():
            conteo = {c: int(n) for c, n in conteo.items()}
            # Migración de mazos antiguos (más chicos): se rellenan con el
            # recurso base hasta el tamaño del juego; los excedentes quedan
            # como inválidos y el constructor lo señala.
            faltantes = self.definicion.tamano_mazo - sum(conteo.values())
            if faltantes > 0:
                recurso = self.definicion.recurso
                conteo[recurso] = conteo.get(recurso, 0) + faltantes
            self.mazos[nombre] = conteo

    def guardar(self) -> None:
        self.ruta.write_text(json.dumps(self.mazos, indent=2, ensure_ascii=False),
                              encoding="utf-8")

    def nombres(self) -> list[str]:
        return list(self.mazos)

    def crear(self, nombre: str) -> tuple[bool, str]:
        nombre = nombre.strip()
        if not nombre:
            return False, "El mazo necesita un nombre."
        if nombre in self.mazos:
            return False, f"Ya existe un mazo llamado '{nombre}'."
        self.mazos[nombre] = {}  # mazo vacío: se llena desde la colección importada
        self.guardar()
        return True, f"Mazo '{nombre}' creado."

    def eliminar(self, nombre: str) -> bool:
        if nombre in self.mazos:
            del self.mazos[nombre]
            self.guardar()
            return True
        return False

    def agregar_carta(self, mazo: str, carta: str, coleccion: Coleccion) -> tuple[bool, str]:
        conteo = self.mazos[mazo]
        copias = conteo.get(carta, 0)
        if not coleccion.existe(carta):
            return False, "Esa carta no existe."
        tope = limite_copias(carta, coleccion, self.definicion)
        if tope is not None and copias >= tope:
            unidad = "copia" if tope == 1 else "copias"
            return False, f"Máximo {tope} {unidad} por carta."
        conteo[carta] = copias + 1
        self.guardar()
        return True, f"+1 {carta}."

    def quitar_carta(self, mazo: str, carta: str) -> tuple[bool, str]:
        conteo = self.mazos[mazo]
        if conteo.get(carta, 0) <= 0:
            return False, "No hay copias de esa carta en el mazo."
        conteo[carta] -= 1
        if conteo[carta] == 0:
            del conteo[carta]
        self.guardar()
        return True, f"-1 {carta}."

    def construir_mazo(self, nombre: str, coleccion: Coleccion) -> list[Carta]:
        return construir(self.mazos[nombre], coleccion)
