"""Árbol de habilidades con progresión persistente entre partidas.

Tres ramas — Guerrero, Machi y Mercader — con nodos encadenados por
requisitos. Los puntos se ganan jugando partidas y los bonos desbloqueados
se aplican al comenzar cada partida.
"""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Optional

PUNTOS_POR_VICTORIA = 3
PUNTOS_POR_DERROTA = 1

RAMA_GUERRERO = "Guerrero"
RAMA_MACHI = "Machi"
RAMA_MERCADER = "Mercader"


@dataclass(frozen=True)
class Nodo:
    id: str
    nombre: str
    rama: str
    coste: int
    descripcion: str
    bonos: dict
    requisito: Optional[str] = None  # id del nodo previo de la rama


ARBOL: dict[str, Nodo] = {
    # Rama Guerrero: combate directo
    "grito_guerra": Nodo(
        "grito_guerra", "Grito de Guerra", RAMA_GUERRERO, 1,
        "Tus aliados tienen +1 de fuerza.", {"fuerza_aliados": 1}),
    "piel_cuero": Nodo(
        "piel_cuero", "Piel de Cuero", RAMA_GUERRERO, 2,
        "Tu castillo resiste 1 punto de daño por turno.", {"proteccion_por_turno": 1},
        requisito="grito_guerra"),
    "furia_camahueto": Nodo(
        "furia_camahueto", "Furia del Camahueto", RAMA_GUERRERO, 3,
        "Tus aliados tienen otro +1 de fuerza.", {"fuerza_aliados": 1},
        requisito="piel_cuero"),

    # Rama Machi: sanación y magia
    "yerbas": Nodo(
        "yerbas", "Yerbas Medicinales", RAMA_MACHI, 1,
        "Al final de tu turno, recuperas 1 carta del cementerio a tu castillo.",
        {"recuperacion_final_turno": 1}),
    "machitun_mayor": Nodo(
        "machitun_mayor", "Machitún Mayor", RAMA_MACHI, 2,
        "Tus talismanes cuestan 1 oro menos.", {"descuento_talismanes": 1},
        requisito="yerbas"),
    "favor_trentren": Nodo(
        "favor_trentren", "Favor de Tren-Tren", RAMA_MACHI, 3,
        "Tu castillo resiste 1 punto de daño adicional por turno.",
        {"proteccion_por_turno": 1},
        requisito="machitun_mayor"),

    # Rama Mercader: economía y cartas
    "pepitas": Nodo(
        "pepitas", "Pepitas Escondidas", RAMA_MERCADER, 1,
        "Comienzas la partida con 1 Oro extra en tu Reserva.", {"oro_inicial": 1}),
    "rutas": Nodo(
        "rutas", "Rutas Comerciales", RAMA_MERCADER, 2,
        "Robas 1 carta extra en tu mano inicial.", {"mano_extra": 1},
        requisito="pepitas"),
    "tesoro_alicanto": Nodo(
        "tesoro_alicanto", "Tesoro del Alicanto", RAMA_MERCADER, 3,
        "Comienzas la partida con otro Oro extra en tu Reserva.", {"oro_inicial": 1},
        requisito="rutas"),
}


@dataclass
class Perfil:
    puntos: int = 0
    victorias: int = 0
    derrotas: int = 0
    nodos_desbloqueados: list = field(default_factory=list)

    # --- Progresión ---------------------------------------------------------

    def registrar_resultado(self, victoria: bool) -> int:
        ganados = PUNTOS_POR_VICTORIA if victoria else PUNTOS_POR_DERROTA
        self.puntos += ganados
        if victoria:
            self.victorias += 1
        else:
            self.derrotas += 1
        return ganados

    def puede_desbloquear(self, nodo_id: str) -> tuple[bool, str]:
        nodo = ARBOL.get(nodo_id)
        if nodo is None:
            return False, "Ese nodo no existe."
        if nodo_id in self.nodos_desbloqueados:
            return False, "Ya está desbloqueado."
        if nodo.requisito and nodo.requisito not in self.nodos_desbloqueados:
            requisito = ARBOL[nodo.requisito]
            return False, f"Requiere desbloquear antes '{requisito.nombre}'."
        if self.puntos < nodo.coste:
            return False, f"Necesitas {nodo.coste} puntos (tienes {self.puntos})."
        return True, ""

    def desbloquear(self, nodo_id: str) -> tuple[bool, str]:
        puede, motivo = self.puede_desbloquear(nodo_id)
        if not puede:
            return False, motivo
        nodo = ARBOL[nodo_id]
        self.puntos -= nodo.coste
        self.nodos_desbloqueados.append(nodo_id)
        return True, f"'{nodo.nombre}' desbloqueado."

    def bonos_totales(self) -> dict:
        bonos: dict = {}
        for nodo_id in self.nodos_desbloqueados:
            nodo = ARBOL.get(nodo_id)
            if nodo is None:
                continue
            for clave, valor in nodo.bonos.items():
                bonos[clave] = bonos.get(clave, 0) + valor
        return bonos

    # --- Persistencia ---------------------------------------------------------

    def guardar(self, ruta: str | Path = "perfil.json") -> None:
        datos = {
            "puntos": self.puntos,
            "victorias": self.victorias,
            "derrotas": self.derrotas,
            "nodos_desbloqueados": self.nodos_desbloqueados,
        }
        Path(ruta).write_text(json.dumps(datos, indent=2, ensure_ascii=False),
                              encoding="utf-8")

    @classmethod
    def cargar(cls, ruta: str | Path = "perfil.json") -> "Perfil":
        ruta = Path(ruta)
        if not ruta.exists():
            return cls()
        datos = json.loads(ruta.read_text(encoding="utf-8"))
        return cls(
            puntos=datos.get("puntos", 0),
            victorias=datos.get("victorias", 0),
            derrotas=datos.get("derrotas", 0),
            nodos_desbloqueados=[n for n in datos.get("nodos_desbloqueados", []) if n in ARBOL],
        )
