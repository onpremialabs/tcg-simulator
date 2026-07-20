"""Definición de los tipos de carta del juego (reglas oficiales)."""

from __future__ import annotations

from dataclasses import dataclass, field

TIPO_ALIADO = "Aliado"
TIPO_TALISMAN = "Talismán"
TIPO_ARMA = "Arma"
TIPO_TOTEM = "Tótem"
TIPO_ORO = "Oro"

# Estado de jugabilidad de una carta importada (cobertura del motor):
# cuánto de su habilidad oficial se representa como datos ejecutables.
JUGABLE = "jugable"      # su habilidad se representa por completo
PARCIAL = "parcial"      # se representa en parte
PENDIENTE = "pendiente"  # efecto aún no soportado (conserva su texto de reglas)


@dataclass
class Carta:
    nombre: str
    tipo: str
    coste: int = 0
    descripcion: str = ""
    habilidades: list = field(default_factory=list)
    imagen: str | None = None  # ruta a un PNG/JPG con el arte de la carta
    # Palabras clave de estado (exhumar, relámpago, inmunidad, única, retorno,
    # furia, absorción, mercenario, barrera). Se guardan sin tildes.
    palabras_clave: set = field(default_factory=set)
    # Texto de reglas original transcrito de la carta física (fuente de verdad).
    # Se conserva siempre, aunque su comportamiento aún no se ejecute.
    texto_reglas: str = ""
    # Cuánto de su habilidad oficial ejecuta el motor: JUGABLE/PARCIAL/PENDIENTE.
    estado_jugabilidad: str = PENDIENTE
    # Efectos Cancelados: mientras esté en juego, sus habilidades no se
    # disparan y sus palabras clave se apagan. Se limpia al salir del juego.
    cancelada: bool = False
    # Descriptor de reducción de coste al jugarla (spec 007). None = sin
    # reducción. Formas: {"cantidad": n, "por_raza": "Eterno"},
    # {"cantidad": n, "por": "aliados"|"mano"}, {"cantidad": n, "si_raza": "Héroe"}.
    # Lo evalúa `Jugador.coste_de` contra el estado propio, con piso 0.
    reduccion_coste: dict | None = None

    def tiene(self, palabra: str) -> bool:
        """True si la carta porta la palabra clave indicada (sin tildes)."""
        return not self.cancelada and palabra in self.palabras_clave

    def __str__(self) -> str:
        return f"{self.nombre} [{self.tipo}, coste {self.coste}]"


@dataclass
class Aliado(Carta):
    """Criatura que ataca el Castillo rival y defiende el propio."""

    fuerza: int = 1
    fuerza_extra: int = 0  # bonos permanentes (bendiciones, maleficios)
    raza: str | None = None
    armas: list = field(default_factory=list)  # Armas anexadas a este portador
    mareo: bool = True  # no puede atacar el turno en que entra en juego
    imbloqueable: bool = False

    @property
    def fuerza_base_total(self) -> int:
        return self.fuerza + self.fuerza_extra + sum(a.bono_fuerza for a in self.armas)

    def __str__(self) -> str:
        raza = f", {self.raza}" if self.raza else ""
        equipo = f" +{len(self.armas)}arma" if self.armas else ""
        return f"{self.nombre} [F{self.fuerza_base_total}{raza}, coste {self.coste}]{equipo}"


@dataclass
class Arma(Carta):
    """Equipo que se anexa a un Aliado portador y le da fuerza extra.

    Si el portador sale del juego, sus armas anexadas van al Cementerio.
    """

    bono_fuerza: int = 1


@dataclass
class Totem(Carta):
    """Permanente de la Línea de Apoyo con un efecto continuo.

    `bono_continuo` describe el efecto como datos, por ejemplo
    {"fuerza_aliados": 1, "raza": "Bestia"} — tus Aliados Bestia ganan +1
    mientras el Tótem esté en juego (raza None aplica a todos).
    """

    bono_continuo: dict = field(default_factory=dict)


def crear_oro(nombre: str = "Oro") -> Carta:
    """La carta de recurso base. Su nombre lo fija la definición del juego
    (en Mitos del Sur, "Oro"); su mecánica es siempre TIPO_ORO."""
    return Carta(
        nombre=nombre,
        tipo=TIPO_ORO,
        coste=0,
        descripcion="Recurso de pago. Puedes poner uno por turno en tu Reserva; "
                    "debe ser la primera carta que juegues en tu Vigilia.",
    )
