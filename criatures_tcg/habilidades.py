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
OBJ_PERMANENTE_RIVAL = "permanente_rival"  # aliados y tótems rivales en juego


def es_cancelacion(carta) -> bool:
    """True si la carta porta un efecto 'cancelar' (Cancelación de efectos)."""
    return any(getattr(h.efecto, "etiqueta", None) == "cancelar"
               for h in carta.habilidades)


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
#
# Cada fábrica etiqueta su efecto (`etiqueta` + `magnitud`) para que los
# controladores puedan razonar sobre él como datos —por ejemplo, la IA evita
# jugar "recuperar" con el Cementerio vacío— sin ejecutar el closure.

def _etiquetar(efecto: Callable, etiqueta: str, magnitud: int = 0) -> Callable:
    efecto.etiqueta = etiqueta
    efecto.magnitud = magnitud
    return efecto


def dana_castillo_rival(cantidad: int) -> Callable:
    def efecto(motor, jugador, fuente, objetivo=None):
        rival = motor.rival(jugador)
        motor.dana_castillo(rival, cantidad)
    return _etiquetar(efecto, "botar_rival", cantidad)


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
    return _etiquetar(efecto, "recuperar", cantidad)


def roba_cartas(cantidad: int) -> Callable:
    def efecto(motor, jugador, fuente, objetivo=None):
        motor.robar(jugador, cantidad)
    return _etiquetar(efecto, "robar", cantidad)


def rival_descarta(cantidad: int) -> Callable:
    def efecto(motor, jugador, fuente, objetivo=None):
        rival = motor.rival(jugador)
        motor.descartar_al_azar(rival, cantidad)
    return _etiquetar(efecto, "descartar_rival", cantidad)


def modifica_fuerza(cantidad: int) -> Callable:
    """Suma (o resta, si es negativo) fuerza permanente al objetivo."""
    def efecto(motor, jugador, fuente, objetivo=None):
        if objetivo is not None:
            objetivo.fuerza_extra += cantidad
            motor.verificar_muertes()
    return _etiquetar(efecto, "modificar_fuerza", cantidad)


def gana_fuerza_propia(cantidad: int) -> Callable:
    """El propio aliado fuente gana fuerza permanente."""
    def efecto(motor, jugador, fuente, objetivo=None):
        fuente.fuerza_extra += cantidad
    return _etiquetar(efecto, "ganar_fuerza", cantidad)


def destruye_aliado_debil(fuerza_maxima: int) -> Callable:
    """Destruye el objetivo si su fuerza es menor o igual al límite."""
    def efecto(motor, jugador, fuente, objetivo=None):
        if objetivo is not None:
            rival = motor.rival(jugador)
            if motor.fuerza_efectiva(rival, objetivo) <= fuerza_maxima:
                motor.destruir_aliado(rival, objetivo)
    return _etiquetar(efecto, "destruir_debil", fuerza_maxima)


def remueve_aliado_debil(fuerza_maxima: int) -> Callable:
    """Envía el objetivo a la Remoción si su fuerza no supera el límite.

    A diferencia de destruir, la carta no muere: no dispara "al morir".
    """
    def efecto(motor, jugador, fuente, objetivo=None):
        if objetivo is not None:
            rival = motor.rival(jugador)
            if motor.fuerza_efectiva(rival, objetivo) <= fuerza_maxima:
                motor.remover_aliado(rival, objetivo)
    return _etiquetar(efecto, "remover_debil", fuerza_maxima)


def destierra_aliado_debil(fuerza_maxima: int) -> Callable:
    """Envía el objetivo al Destierro (exilio casi irrecuperable) si su
    fuerza no supera el límite. Tampoco dispara "al morir"."""
    def efecto(motor, jugador, fuente, objetivo=None):
        if objetivo is not None:
            rival = motor.rival(jugador)
            if motor.fuerza_efectiva(rival, objetivo) <= fuerza_maxima:
                motor.desterrar_aliado(rival, objetivo)
    return _etiquetar(efecto, "desterrar_debil", fuerza_maxima)


def destruye_objetivo() -> Callable:
    """Destruye el Aliado objetivo, sin importar su fuerza ('destruye el
    Aliado objetivo' del set VK). Dispara su 'al morir' si lo tiene."""
    def efecto(motor, jugador, fuente, objetivo=None):
        if objetivo is not None:
            motor.destruir_aliado(motor.rival(jugador), objetivo)
    return _etiquetar(efecto, "destruir_objetivo")


def destierra_objetivo() -> Callable:
    """Destierra el Aliado objetivo, sin importar su fuerza. No dispara
    'al morir' (sale del juego sin morir)."""
    def efecto(motor, jugador, fuente, objetivo=None):
        if objetivo is not None:
            motor.desterrar_aliado(motor.rival(jugador), objetivo)
    return _etiquetar(efecto, "desterrar_objetivo")


def remueve_castillo_rival(cantidad: int) -> Callable:
    """Remueve las N primeras cartas del Castillo rival a su Remoción (no van
    al Cementerio ni disparan 'al morir')."""
    def efecto(motor, jugador, fuente, objetivo=None):
        rival = motor.rival(jugador)
        sacadas = 0
        for _ in range(cantidad):
            if not rival.castillo:
                break
            rival.remocion.append(rival.castillo.pop())
            sacadas += 1
        if sacadas:
            motor.log(f"  El castillo de {rival.nombre} pierde {sacadas} carta(s) "
                      f"por Remoción ({len(rival.castillo)} restantes).")
        if not rival.castillo:
            motor.log(f"  ¡El castillo de {rival.nombre} se quedó sin cartas!")
    return _etiquetar(efecto, "remover_castillo", cantidad)


def busca_en_castillo(filtro: str | None = None) -> Callable:
    """Busca en el Castillo propio una carta que cumpla el filtro, la sube a la
    Mano y baraja el Castillo (para preservar la información oculta).

    `filtro`: None (cualquiera), "aliado", "totem", "oro" (recurso) o una raza.
    El controlador elige entre las candidatas; si no implementa la elección, se
    toma la de mayor coste.
    """
    import random
    from .cartas import TIPO_ALIADO, TIPO_ORO, TIPO_TOTEM

    def cumple(carta) -> bool:
        if filtro is None:
            return True
        if filtro == "aliado":
            return carta.tipo == TIPO_ALIADO
        if filtro == "totem":
            return carta.tipo == TIPO_TOTEM
        if filtro == "oro":
            return carta.tipo == TIPO_ORO
        return getattr(carta, "raza", None) == filtro

    def efecto(motor, jugador, fuente, objetivo=None):
        candidatos = [c for c in jugador.castillo if cumple(c)]
        if not candidatos:
            return
        elegir = getattr(jugador.controlador, "elegir_del_castillo", None)
        descripcion = f"Busca en tu Castillo ({filtro or 'cualquier carta'})"
        elegida = elegir(motor, jugador, candidatos, descripcion) if elegir else None
        if elegida not in candidatos:
            elegida = max(candidatos, key=lambda c: c.coste)  # defecto: la más cara
        jugador.castillo.remove(elegida)
        jugador.mano.append(elegida)
        random.shuffle(jugador.castillo)  # el orden del Castillo sigue oculto
        motor.log(f"  {jugador.nombre} busca {elegida.nombre} en su Castillo "
                  f"y la sube a su Mano.")
    return _etiquetar(efecto, "buscar")


def agrupa_recurso(cantidad: int) -> Callable:
    """Devuelve hasta N cartas de Oro Pagado a la Reserva del jugador (le da
    recurso extra este turno)."""
    def efecto(motor, jugador, fuente, objetivo=None):
        movidas = 0
        for _ in range(cantidad):
            if not jugador.oro_pagado:
                break
            jugador.reserva_oro.append(jugador.oro_pagado.pop())
            movidas += 1
        if movidas:
            motor.log(f"  {jugador.nombre} agrupa {movidas} Oro(s) "
                      f"({len(jugador.reserva_oro)} en Reserva).")
    return _etiquetar(efecto, "agrupar", cantidad)


def rebota_objetivo() -> Callable:
    """Devuelve el Aliado objetivo a la mano de su dueño (sale de juego sin
    morir; sus armas van al Cementerio, como toda salida de juego)."""
    def efecto(motor, jugador, fuente, objetivo=None):
        if objetivo is not None:
            motor.rebotar_aliado(motor.rival(jugador), objetivo)
    return _etiquetar(efecto, "rebote")


def roba_control() -> Callable:
    """Toma el control del Aliado objetivo rival: pasa a tu Línea de Defensa."""
    def efecto(motor, jugador, fuente, objetivo=None):
        if objetivo is not None:
            motor.robar_control(jugador, objetivo)
    return _etiquetar(efecto, "robar_control")


def impide_bloqueos() -> Callable:
    """Este turno, el rival no puede declarar bloqueadores."""
    def efecto(motor, jugador, fuente, objetivo=None):
        motor.sin_bloqueos_de = motor.rival(jugador)
    return _etiquetar(efecto, "impedir_bloqueos")


def cancela_efectos() -> Callable:
    """Cancela los efectos del permanente objetivo (aliado o tótem rival):
    sus habilidades dejan de dispararse, sus palabras clave se apagan y sus
    bonos continuos cesan mientras siga en juego. La carta no se destruye."""
    def efecto(motor, jugador, fuente, objetivo=None):
        if objetivo is not None:
            motor.cancelar_efectos(objetivo)
    return _etiquetar(efecto, "cancelar")
