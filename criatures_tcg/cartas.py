"""Definición de los tipos de carta del juego."""

from __future__ import annotations

from dataclasses import dataclass, field

TIPO_ALIADO = "Aliado"
TIPO_TALISMAN = "Talismán"
TIPO_ARMA = "Arma"
TIPO_ORO = "Oro"


@dataclass
class Carta:
    nombre: str
    tipo: str
    coste: int = 0
    descripcion: str = ""
    habilidades: list = field(default_factory=list)
    imagen: str | None = None  # ruta a un PNG con el arte de la carta

    def __str__(self) -> str:
        return f"{self.nombre} [{self.tipo}, coste {self.coste}]"


@dataclass
class Aliado(Carta):
    """Criatura que lucha en la mesa. Su fuerza es ataque y vida a la vez."""

    fuerza: int = 1
    fuerza_extra: int = 0  # bonos permanentes (armas, bendiciones, maleficios)
    agotado: bool = False
    mareo: bool = True  # no puede atacar el turno en que entra en juego
    imbloqueable: bool = False

    @property
    def fuerza_base_total(self) -> int:
        return self.fuerza + self.fuerza_extra

    def __str__(self) -> str:
        estado = " (agotado)" if self.agotado else ""
        return f"{self.nombre} [F{self.fuerza_base_total}, coste {self.coste}]{estado}"


def crear_oro() -> Carta:
    return Carta(
        nombre="Oro",
        tipo=TIPO_ORO,
        coste=0,
        descripcion="Riqueza de la tierra. Juega uno por turno para pagar tus cartas.",
    )
