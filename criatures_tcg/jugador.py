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

from .cartas import Aliado, Carta, TIPO_ORO, TIPO_TALISMAN

MANO_INICIAL = 8
LIMITE_MANO = 8


class Jugador:
    def __init__(self, nombre: str, mazo: list[Carta], controlador, bonos: dict | None = None):
        self.nombre = nombre
        self.controlador = controlador
        self.bonos = dict(bonos or {})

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

        self.proteccion_restante = self.bonos.get("proteccion_por_turno", 0)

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
        oros_iniciales = 1 + self.bonos.get("oro_inicial", 0)
        while len(self.reserva_oro) < oros_iniciales:
            oro = next((c for c in self.castillo
                        if c.tipo == TIPO_ORO and not c.habilidades), None)
            if oro is None:
                break
            self.castillo.remove(oro)
            self.reserva_oro.append(oro)
        if barajar:
            random.shuffle(self.castillo)
        self.robar(MANO_INICIAL + self.bonos.get("mano_extra", 0))

    def mulligan(self, repeticion: int) -> None:
        """Devuelve la mano al Castillo y roba una mano con una carta menos."""
        self.castillo.extend(self.mano)
        self.mano.clear()
        random.shuffle(self.castillo)
        cantidad = max(1, MANO_INICIAL + self.bonos.get("mano_extra", 0) - repeticion)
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
        coste = carta.coste
        if carta.tipo == TIPO_TALISMAN:
            coste -= self.bonos.get("descuento_talismanes", 0)
        return max(0, coste)

    def pagar(self, coste: int) -> bool:
        if len(self.reserva_oro) < coste:
            return False
        for _ in range(coste):
            self.oro_pagado.append(self.reserva_oro.pop())
        return True

    def esta_vivo(self) -> bool:
        return len(self.castillo) > 0
