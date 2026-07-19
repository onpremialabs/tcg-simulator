"""Definiciones de juego: el núcleo no conoce ningún juego concreto.

Un juego se declara como datos en `juegos/<id>/juego.json` (el manifiesto).
El manifiesto fija la identidad y los parámetros de reglas (límites de mazo y
mano, mulligans, recurso, palabras clave y efectos habilitados, árbol de
habilidades, carpeta de cartas). El núcleo recibe una `DefinicionJuego` y lee
de ella todo lo que antes eran constantes.

`MITOS_DEL_SUR` es la definición por defecto (los valores históricos del
proyecto): mantiene la compatibilidad cuando no se inyecta ninguna definición
y sirve de único juego cuando la carpeta `juegos/` no existe.

Ver la guía completa en `docs/crear_un_juego.md`.
"""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path

from .vocabulario import EFECTOS, PALABRAS_CLAVE_ESTADO

CARPETA_JUEGOS = Path("juegos")
ARCHIVO_MANIFIESTO = "juego.json"

# Pool de palabras clave y efectos que el motor implementa hoy. Un manifiesto
# solo puede habilitar elementos de estos conjuntos (constitución III: la
# mecánica nueva se agrega primero al núcleo como dato genérico).
PALABRAS_DISPONIBLES = frozenset(PALABRAS_CLAVE_ESTADO) | {"imbloqueable", "anulacion"}
EFECTOS_DISPONIBLES = frozenset(EFECTOS)


class ErrorDeManifiesto(ValueError):
    """Manifiesto inválido. El mensaje siempre nombra juego, campo y motivo."""


@dataclass(frozen=True)
class DefinicionJuego:
    """Los parámetros de reglas de un juego, como datos validados."""

    id: str
    nombre: str
    descripcion: str = ""
    tamano_mazo: int = 50
    copias_maximas: int = 3
    mano_inicial: int = 8
    limite_mano: int = 8
    mulligans_maximos: int = 7
    limite_turnos: int = 200
    recurso: str = "Oro"                # nombre de la carta de recurso base
    palabras_clave: tuple = ()          # habilitadas para este juego
    efectos: tuple = ()                 # vocabulario de efectos habilitado
    arbol: dict = field(default_factory=dict)  # ramas → nodos (declarativo)
    carpeta_cartas: str = "cartas"      # planilla + imágenes del juego


MITOS_DEL_SUR = DefinicionJuego(
    id="mitos_del_sur",
    nombre="Criatures TCG — Mitos del Sur",
    descripcion="Reglas oficiales de Mitos y Leyendas con la mitología chilena.",
    tamano_mazo=50, copias_maximas=3, mano_inicial=8, limite_mano=8,
    mulligans_maximos=7, limite_turnos=200, recurso="Oro",
    palabras_clave=tuple(sorted(PALABRAS_DISPONIBLES)),
    efectos=tuple(sorted(EFECTOS_DISPONIBLES)),
    carpeta_cartas="cartas",
)


def _error(origen: str, campo: str, motivo: str) -> ErrorDeManifiesto:
    return ErrorDeManifiesto(f"juego '{origen}', campo '{campo}': {motivo}")


def validar_manifiesto(datos: dict, origen: str,
                       carpeta_juego: Path | None = None) -> DefinicionJuego:
    """Valida un manifiesto y devuelve su DefinicionJuego.

    Todo error indica juego, campo y motivo (y las opciones válidas cuando
    aplica). `carpeta_juego` permite resolver `carpeta_cartas` relativa a la
    carpeta del juego; si ahí no existe, se interpreta relativa a la raíz.
    """
    if not isinstance(datos, dict):
        raise _error(origen, "(raíz)", "el manifiesto debe ser un objeto JSON")

    def texto(campo: str, obligatorio: bool = False, defecto: str = "") -> str:
        valor = datos.get(campo, defecto)
        if obligatorio and (not isinstance(valor, str) or not valor.strip()):
            raise _error(origen, campo, "es obligatorio y debe ser texto no vacío")
        if not isinstance(valor, str):
            raise _error(origen, campo, "debe ser texto")
        return valor.strip()

    def entero(campo: str, defecto: int, minimo: int) -> int:
        valor = datos.get(campo, defecto)
        if not isinstance(valor, int) or isinstance(valor, bool):
            raise _error(origen, campo, "debe ser un número entero")
        if valor < minimo:
            raise _error(origen, campo, f"debe ser {minimo} o más (vale {valor})")
        return valor

    id_juego = texto("id", obligatorio=True)
    nombre = texto("nombre", obligatorio=True)
    tamano_mazo = entero("tamano_mazo", 50, 1)
    copias_maximas = entero("copias_maximas", 3, 1)
    mano_inicial = entero("mano_inicial", 8, 1)
    limite_mano = entero("limite_mano", 8, 1)
    mulligans = entero("mulligans_maximos", 7, 0)
    limite_turnos = entero("limite_turnos", 200, 1)
    if mano_inicial > tamano_mazo:
        raise _error(origen, "mano_inicial",
                     f"no puede superar el tamaño del mazo ({tamano_mazo})")

    palabras = datos.get("palabras_clave", sorted(PALABRAS_DISPONIBLES))
    if not isinstance(palabras, list):
        raise _error(origen, "palabras_clave", "debe ser una lista")
    desconocidas = sorted(set(palabras) - PALABRAS_DISPONIBLES)
    if desconocidas:
        raise _error(origen, "palabras_clave",
                     f"no soportadas por el motor: {desconocidas}. "
                     f"Disponibles: {sorted(PALABRAS_DISPONIBLES)}")

    efectos = datos.get("efectos", sorted(EFECTOS_DISPONIBLES))
    if not isinstance(efectos, list):
        raise _error(origen, "efectos", "debe ser una lista")
    desconocidos = sorted(set(efectos) - EFECTOS_DISPONIBLES)
    if desconocidos:
        raise _error(origen, "efectos",
                     f"no soportados por el motor: {desconocidos}. "
                     f"Disponibles: {sorted(EFECTOS_DISPONIBLES)}")

    arbol = datos.get("arbol", {})
    if not isinstance(arbol, dict):
        raise _error(origen, "arbol", "debe ser un objeto {rama: [nodos]}")

    carpeta_cartas = texto("carpeta_cartas", defecto="cartas") or "cartas"
    if carpeta_juego is not None:
        local = carpeta_juego / carpeta_cartas
        if local.exists():
            carpeta_cartas = str(local)

    return DefinicionJuego(
        id=id_juego, nombre=nombre, descripcion=texto("descripcion"),
        tamano_mazo=tamano_mazo, copias_maximas=copias_maximas,
        mano_inicial=mano_inicial, limite_mano=limite_mano,
        mulligans_maximos=mulligans, limite_turnos=limite_turnos,
        recurso=texto("recurso", defecto="Oro") or "Oro",
        palabras_clave=tuple(sorted(palabras)), efectos=tuple(sorted(efectos)),
        arbol=arbol, carpeta_cartas=carpeta_cartas,
    )


class RegistroJuegos:
    """Descubre las definiciones de `juegos/` y reporta las inválidas.

    Un manifiesto roto NO tumba el registro: queda anotado en `errores` y los
    demás juegos cargan igual. Si no hay carpeta `juegos/` (o quedó vacía),
    Mitos del Sur actúa como único juego, para compatibilidad.
    """

    def __init__(self, carpeta: str | Path = CARPETA_JUEGOS):
        self.carpeta = Path(carpeta)
        self.juegos: dict[str, DefinicionJuego] = {}
        self.errores: list[str] = []
        self._descubrir()

    def _descubrir(self) -> None:
        if self.carpeta.is_dir():
            for manifiesto in sorted(self.carpeta.glob(f"*/{ARCHIVO_MANIFIESTO}")):
                origen = manifiesto.parent.name
                try:
                    datos = json.loads(manifiesto.read_text(encoding="utf-8"))
                except (OSError, json.JSONDecodeError) as error:
                    self.errores.append(
                        f"juego '{origen}': manifiesto ilegible ({error})")
                    continue
                try:
                    definicion = validar_manifiesto(datos, origen,
                                                    carpeta_juego=manifiesto.parent)
                except ErrorDeManifiesto as error:
                    self.errores.append(str(error))
                    continue
                if definicion.id in self.juegos:
                    self.errores.append(
                        f"juego '{origen}': id duplicado '{definicion.id}'")
                    continue
                self.juegos[definicion.id] = definicion
        if not self.juegos:
            self.juegos[MITOS_DEL_SUR.id] = MITOS_DEL_SUR

    def nombres(self) -> list[str]:
        return list(self.juegos)

    def obtener(self, id_juego: str) -> DefinicionJuego:
        return self.juegos[id_juego]

    def por_defecto(self) -> DefinicionJuego:
        return self.juegos.get(MITOS_DEL_SUR.id) or next(iter(self.juegos.values()))
