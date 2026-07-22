"""Estado de un jugador durante la partida, organizado por zonas.

Según las reglas oficiales, el Castillo ES el mazo: el daño recibido bota
cartas del Castillo al Cementerio y el jugador pierde cuando su Castillo se
queda sin cartas.

Las cartas del Castillo están BOCA ABAJO (información oculta): ninguna
interfaz debe revelar su contenido ni su orden. Una carta solo se revela
cuando sale del Castillo — botada al Cementerio, enviada a la Remoción o al
Destierro, robada a la mano, o movida por el efecto de una habilidad.

Zonas fuera del juego y su disposición en la mesa física:
- Remoción: al lado izquierdo del Oro Pagado, sobre el Cementerio. Reciben
  aquí las cartas retiradas del juego por efectos (sin morir: no disparan
  "al morir").
- Cementerio: cartas destruidas, descartadas y botadas (zona pública).
- Destierro: debajo del Cementerio; el exilio casi irrecuperable.
"""

from __future__ import annotations

import random

from .cartas import Aliado, Carta, TIPO_ORO
from .definicion_juego import MITOS_DEL_SUR

# Valores por defecto (compatibilidad): coinciden con la definición de Mitos
# del Sur. El juego real los lee de su `DefinicionJuego`, no de estas
# constantes; se conservan para código y pruebas que aún no inyectan una.
MANO_INICIAL = MITOS_DEL_SUR.mano_inicial
LIMITE_MANO = MITOS_DEL_SUR.limite_mano


class Jugador:
    def __init__(self, nombre: str, mazo: list[Carta], controlador,
                 definicion=MITOS_DEL_SUR):
        self.nombre = nombre
        self.controlador = controlador
        self.definicion = definicion
        self._motor = None  # lo asigna el Motor; da acceso al rival y al turno

        # Fuera del juego (el Castillo permanece boca abajo)
        self.castillo: list[Carta] = list(mazo)  # el final de la lista es el tope
        self.mano: list[Carta] = []
        self.cementerio: list[Carta] = []
        self.remocion: list[Carta] = []
        self.destierro: list[Carta] = []

        # Campo de batalla
        self.linea_defensa: list[Aliado] = []
        self.linea_ataque: list[Aliado] = []
        self.linea_apoyo: list[Carta] = []   # Tótems
        self.reserva_oro: list[Carta] = []
        self.oro_pagado: list[Carta] = []

        self.proteccion_restante = 0

    # --- Zonas -----------------------------------------------------------------

    @property
    def aliados(self) -> list[Aliado]:
        """Todos los aliados en juego (Defensa + Ataque)."""
        return self.linea_defensa + self.linea_ataque

    def quitar_de_juego(self, aliado: Aliado) -> None:
        if aliado in self.linea_defensa:
            self.linea_defensa.remove(aliado)
        if aliado in self.linea_ataque:
            self.linea_ataque.remove(aliado)

    # --- Preparación --------------------------------------------------------------

    def preparar(self, barajar: bool = True) -> None:
        """Oro inicial a la Reserva, barajar y robar la mano inicial."""
        if not self.reserva_oro:
            oro = next((c for c in self.castillo
                        if c.tipo == TIPO_ORO and not c.habilidades), None)
            if oro is not None:
                self.castillo.remove(oro)
                self.reserva_oro.append(oro)
        if barajar:
            random.shuffle(self.castillo)
        self.robar(self.definicion.mano_inicial)

    def mulligan(self, repeticion: int) -> None:
        """Devuelve la mano al Castillo y roba una mano con una carta menos."""
        self.castillo.extend(self.mano)
        self.mano.clear()
        random.shuffle(self.castillo)
        cantidad = max(1, self.definicion.mano_inicial - repeticion)
        self.robar(cantidad)

    # --- Cartas -----------------------------------------------------------------

    def robar(self, cantidad: int = 1) -> list[Carta]:
        robadas: list[Carta] = []
        for _ in range(cantidad):
            if not self.castillo:
                break
            robadas.append(self.castillo.pop())
        self.mano.extend(robadas)
        return robadas

    def botar(self, cantidad: int = 1) -> list[Carta]:
        """Envía las primeras cartas del Castillo al Cementerio (daño)."""
        botadas: list[Carta] = []
        for _ in range(cantidad):
            if not self.castillo:
                break
            carta = self.castillo.pop()
            self.cementerio.append(carta)
            botadas.append(carta)
        return botadas

    def coste_de(self, carta: Carta) -> int:
        """Coste efectivo: el impreso menos la reducción declarada (spec 007),
        evaluada contra el estado propio del jugador, con piso 0."""
        return max(0, carta.coste - self._reduccion_de(carta))

    def _reduccion_de(self, carta: Carta) -> int:
        descriptor = getattr(carta, "reduccion_coste", None)
        if not descriptor:
            return 0
        cantidad = descriptor.get("cantidad", 0)
        # Condicional simple: baja cantidad si controlas algún aliado de la raza.
        raza_si = descriptor.get("si_raza")
        if raza_si is not None:
            return cantidad if any(a.raza == raza_si for a in self.aliados) else 0
        # Por cada aliado propio de una raza.
        raza = descriptor.get("por_raza")
        if raza is not None:
            return cantidad * sum(1 for a in self.aliados if a.raza == raza)
        # Por cada aliado propio / por cada carta en la mano.
        por = descriptor.get("por")
        if por == "aliados":
            return cantidad * len(self.aliados)
        if por == "mano":
            return cantidad * len(self.mano)
        # --- Formas que dependen del rival o del turno (spec 008) ---
        if descriptor.get("por_cementerio_rival"):
            rival = self._motor.rival(self) if self._motor else None
            return descriptor["por_cementerio_rival"] * (len(rival.cementerio) if rival else 0)
        raza_turno = descriptor.get("si_jugaste_raza")
        if raza_turno is not None:
            jugadas = self._motor.razas_jugadas_turno if self._motor else set()
            return cantidad if raza_turno in jugadas else 0
        umbral = descriptor.get("si_mano_max")
        if umbral is not None:
            return cantidad if len(self.mano) <= umbral else 0
        return 0

    def pagar(self, coste: int) -> bool:
        if len(self.reserva_oro) < coste:
            return False
        for _ in range(coste):
            self.oro_pagado.append(self.reserva_oro.pop())
        return True

    def esta_vivo(self) -> bool:
        return len(self.castillo) > 0
