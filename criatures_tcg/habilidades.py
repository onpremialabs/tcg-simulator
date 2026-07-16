"""Sistema de habilidades: efectos con disparadores.

Cada habilidad tiene un disparador (cuándo se activa) y un efecto (qué hace).
Los efectos reciben siempre (motor, jugador, fuente, objetivo) para que la
lógica del juego quede desacoplada de las cartas concretas.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Callable, Optional

# Disparadores
AL_ENTRAR = "al_entrar"    # el aliado entra en juego
AL_ATACAR = "al_atacar"    # el aliado es declarado atacante
AL_MORIR = "al_morir"      # el aliado va al cementerio
AL_JUGAR = "al_jugar"      # se juega la carta (talismanes y armas)
AL_BLOQUEAR = "al_bloquear"        # el aliado bloquea o es bloqueado
AL_INICIO_FASE = "al_inicio_fase"  # al comienzo de una fase del turno
AL_SALIR = "al_salir"              # la carta sale del juego (cualquier zona)
ACTIVADA = "activada"              # el jugador la dispara pagando su(s) coste(s)
ANULACION = "anulacion"    # talismán de respuesta: anula la carta rival recién jugada


def es_anulacion(carta) -> bool:
    return any(h.disparador == ANULACION for h in carta.habilidades)


def coste_activada(habilidad) -> int:
    """Oros que cuesta disparar una habilidad ACTIVADA (suma de sus `costes`)."""
    return sum(habilidad.costes)


def es_activada(carta) -> bool:
    return any(h.disparador == ACTIVADA for h in carta.habilidades)


def sin_efecto(motor, jugador, fuente, objetivo=None) -> None:
    """Efecto vacío para habilidades que el motor resuelve de forma especial."""

# Tipos de objetivo que puede requerir un efecto
OBJ_ALIADO_PROPIO = "aliado_propio"
OBJ_ALIADO_RIVAL = "aliado_rival"


@dataclass(frozen=True)
class Habilidad:
    nombre: str
    descripcion: str
    disparador: str
    efecto: Callable
    objetivo: Optional[str] = None  # None si no necesita objetivo
    # Costes que el jugador paga para activarla (habilidades ACTIVADA): tupla de
    # enteros = Oros a pagar desde la Reserva. El total es `sum(costes)` (ver
    # `coste_activada`). Se cobran todos o ninguno: si no puede pagarse, la
    # habilidad no se activa.
    costes: tuple = ()
    # True para "puedes…" y para la réplica (coste opcional al jugar la carta).
    opcional: bool = False


# --- Fábricas de efectos -----------------------------------------------------

def dana_castillo_rival(cantidad: int) -> Callable:
    def efecto(motor, jugador, fuente, objetivo=None):
        rival = motor.rival(jugador)
        motor.dana_castillo(rival, cantidad)
    return efecto


def recupera_castillo(cantidad: int) -> Callable:
    """Devuelve cartas del Cementerio al fondo del Castillo (la "curación")."""
    def efecto(motor, jugador, fuente, objetivo=None):
        recuperadas = 0
        for _ in range(cantidad):
            if not jugador.cementerio:
                break
            carta = jugador.cementerio.pop()
            jugador.castillo.insert(0, carta)
            recuperadas += 1
        if recuperadas:
            motor.log(f"  {jugador.nombre} recupera {recuperadas} carta(s) a su Castillo.")
    return efecto


def roba_cartas(cantidad: int) -> Callable:
    def efecto(motor, jugador, fuente, objetivo=None):
        motor.robar(jugador, cantidad)
    return efecto


def rival_descarta(cantidad: int) -> Callable:
    def efecto(motor, jugador, fuente, objetivo=None):
        rival = motor.rival(jugador)
        motor.descartar_al_azar(rival, cantidad)
    return efecto


def modifica_fuerza(cantidad: int) -> Callable:
    """Suma (o resta, si es negativo) fuerza permanente al objetivo."""
    def efecto(motor, jugador, fuente, objetivo=None):
        if objetivo is not None:
            objetivo.fuerza_extra += cantidad
            motor.verificar_muertes()
    return efecto


def gana_fuerza_propia(cantidad: int) -> Callable:
    """El propio aliado fuente gana fuerza permanente."""
    def efecto(motor, jugador, fuente, objetivo=None):
        fuente.fuerza_extra += cantidad
    return efecto


def destruye_aliado_debil(fuerza_maxima: int) -> Callable:
    """Destruye el objetivo si su fuerza es menor o igual al límite."""
    def efecto(motor, jugador, fuente, objetivo=None):
        if objetivo is not None:
            rival = motor.rival(jugador)
            if motor.fuerza_efectiva(rival, objetivo) <= fuerza_maxima:
                motor.destruir_aliado(rival, objetivo)
    return efecto


def remueve_aliado_debil(fuerza_maxima: int) -> Callable:
    """Envía el objetivo a la Remoción si su fuerza no supera el límite.

    A diferencia de destruir, la carta no muere: no dispara "al morir".
    """
    def efecto(motor, jugador, fuente, objetivo=None):
        if objetivo is not None:
            rival = motor.rival(jugador)
            if motor.fuerza_efectiva(rival, objetivo) <= fuerza_maxima:
                motor.remover_aliado(rival, objetivo)
    return efecto


def destierra_aliado_debil(fuerza_maxima: int) -> Callable:
    """Envía el objetivo al Destierro (exilio casi irrecuperable) si su
    fuerza no supera el límite. Tampoco dispara "al morir"."""
    def efecto(motor, jugador, fuente, objetivo=None):
        if objetivo is not None:
            rival = motor.rival(jugador)
            if motor.fuerza_efectiva(rival, objetivo) <= fuerza_maxima:
                motor.desterrar_aliado(rival, objetivo)
    return efecto


def impide_bloqueos() -> Callable:
    """Este turno, el rival no puede declarar bloqueadores."""
    def efecto(motor, jugador, fuente, objetivo=None):
        motor.sin_bloqueos_de = motor.rival(jugador)
    return efecto
