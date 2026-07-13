"""Estado de un jugador durante la partida."""

from __future__ import annotations

import random

from .cartas import Aliado, Carta

CASTILLO_BASE = 20
MANO_INICIAL = 6


class Jugador:
    def __init__(self, nombre: str, mazo: list[Carta], controlador, bonos: dict | None = None):
        self.nombre = nombre
        self.mazo = list(mazo)
        self.controlador = controlador
        self.bonos = dict(bonos or {})

        self.castillo = CASTILLO_BASE + self.bonos.get("castillo_extra", 0)
        self.castillo_maximo = self.castillo
        self.mano: list[Carta] = []
        self.aliados: list[Aliado] = []
        self.cementerio: list[Carta] = []
        self.oros_en_juego = self.bonos.get("oro_inicial", 0)
        self.oro_disponible = 0
        self.sin_cartas = False  # intentó robar con el mazo vacío

    def preparar(self, barajar: bool = True) -> None:
        if barajar:
            random.shuffle(self.mazo)
        self.robar(MANO_INICIAL + self.bonos.get("mano_extra", 0))

    def robar(self, cantidad: int = 1) -> list[Carta]:
        robadas: list[Carta] = []
        for _ in range(cantidad):
            if not self.mazo:
                self.sin_cartas = True
                break
            robadas.append(self.mazo.pop())
        self.mano.extend(robadas)
        return robadas

    def coste_de(self, carta: Carta) -> int:
        from .cartas import TIPO_TALISMAN

        coste = carta.coste
        if carta.tipo == TIPO_TALISMAN:
            coste -= self.bonos.get("descuento_talismanes", 0)
        return max(0, coste)

    def esta_vivo(self) -> bool:
        return self.castillo > 0 and not self.sin_cartas
