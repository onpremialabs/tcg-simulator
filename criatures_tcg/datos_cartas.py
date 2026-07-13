"""Base de datos de cartas: criaturas y hechicería de la mitología chilena.

Cada función `crear_*` devuelve una instancia nueva, porque las cartas
mutan durante la partida (daño, bonos, agotamiento).
"""

from __future__ import annotations

from .cartas import Aliado, Carta, TIPO_ALIADO, TIPO_ARMA, TIPO_TALISMAN, crear_oro
from . import habilidades as h


# --- Aliados -----------------------------------------------------------------

def crear_colocolo() -> Aliado:
    return Aliado(
        nombre="Colo Colo", tipo=TIPO_ALIADO, coste=1, fuerza=1,
        descripcion="Ser nacido de un huevo de gallo. Al morir, robas 1 carta.",
        habilidades=[h.Habilidad(
            "Último aliento", "Al morir, roba 1 carta.",
            h.AL_MORIR, h.roba_cartas(1))],
    )


def crear_chonchon() -> Aliado:
    return Aliado(
        nombre="Chonchón", tipo=TIPO_ALIADO, coste=1, fuerza=1,
        descripcion="Cabeza alada de brujo. Al atacar, daña 1 al castillo rival.",
        habilidades=[h.Habilidad(
            "Mal agüero", "Al atacar, daña 1 al castillo rival.",
            h.AL_ATACAR, h.dana_castillo_rival(1))],
    )


def crear_pincoya() -> Aliado:
    return Aliado(
        nombre="Pincoya", tipo=TIPO_ALIADO, coste=2, fuerza=1,
        descripcion="Espíritu de la abundancia del mar. Al entrar, cura 2 a tu castillo.",
        habilidades=[h.Habilidad(
            "Danza de la abundancia", "Al entrar, cura 2 a tu castillo.",
            h.AL_ENTRAR, h.cura_castillo(2))],
    )


def crear_alicanto() -> Aliado:
    return Aliado(
        nombre="Alicanto", tipo=TIPO_ALIADO, coste=2, fuerza=2,
        descripcion="Ave que se alimenta de oro. Al entrar, robas 1 carta.",
        habilidades=[h.Habilidad(
            "Rastro dorado", "Al entrar, roba 1 carta.",
            h.AL_ENTRAR, h.roba_cartas(1))],
    )


def crear_fiura() -> Aliado:
    return Aliado(
        nombre="Fiura", tipo=TIPO_ALIADO, coste=2, fuerza=2,
        descripcion="Criatura del bosque de aliento maldito. Al entrar, un aliado rival pierde 1 de fuerza.",
        habilidades=[h.Habilidad(
            "Aliento maldito", "Al entrar, un aliado rival pierde 1 de fuerza.",
            h.AL_ENTRAR, h.modifica_fuerza(-1), objetivo=h.OBJ_ALIADO_RIVAL)],
    )


def crear_trauco() -> Aliado:
    return Aliado(
        nombre="Trauco", tipo=TIPO_ALIADO, coste=3, fuerza=3,
        descripcion="Duende embaucador de Chiloé. Al atacar, el rival descarta 1 carta al azar.",
        habilidades=[h.Habilidad(
            "Embrujo", "Al atacar, el rival descarta 1 carta al azar.",
            h.AL_ATACAR, h.rival_descarta(1))],
    )


def crear_peuchen() -> Aliado:
    return Aliado(
        nombre="Peuchén", tipo=TIPO_ALIADO, coste=3, fuerza=2,
        descripcion="Serpiente voladora que bebe sangre. Al atacar, cura 1 a tu castillo.",
        habilidades=[h.Habilidad(
            "Drenar vida", "Al atacar, cura 1 a tu castillo.",
            h.AL_ATACAR, h.cura_castillo(1))],
    )


def crear_cuero() -> Aliado:
    return Aliado(
        nombre="El Cuero", tipo=TIPO_ALIADO, coste=3, fuerza=3,
        descripcion="Manta carnívora que acecha en los lagos.",
    )


def crear_basilisco() -> Aliado:
    return Aliado(
        nombre="Basilisco Chilote", tipo=TIPO_ALIADO, coste=4, fuerza=3,
        descripcion="Su mirada petrifica. Al entrar, destruye un aliado rival de fuerza 2 o menos.",
        habilidades=[h.Habilidad(
            "Mirada pétrea", "Al entrar, destruye un aliado rival de fuerza 2 o menos.",
            h.AL_ENTRAR, h.destruye_aliado_debil(2), objetivo=h.OBJ_ALIADO_RIVAL)],
    )


def crear_invunche() -> Aliado:
    return Aliado(
        nombre="Invunche", tipo=TIPO_ALIADO, coste=4, fuerza=4,
        descripcion="Guardián deforme de la cueva de los brujos. Al morir, daña 2 al castillo rival.",
        habilidades=[h.Habilidad(
            "Rencor de la cueva", "Al morir, daña 2 al castillo rival.",
            h.AL_MORIR, h.dana_castillo_rival(2))],
    )


def crear_camahueto() -> Aliado:
    return Aliado(
        nombre="Camahueto", tipo=TIPO_ALIADO, coste=5, fuerza=4,
        descripcion="Ternero unicornio de fuerza descomunal. Al atacar, gana +1 de fuerza permanente.",
        habilidades=[h.Habilidad(
            "Embestida", "Al atacar, gana +1 de fuerza permanente.",
            h.AL_ATACAR, h.gana_fuerza_propia(1))],
    )


def crear_caleuche() -> Aliado:
    return Aliado(
        nombre="El Caleuche", tipo=TIPO_ALIADO, coste=5, fuerza=4,
        descripcion="Buque fantasma tripulado por brujos. No puede ser bloqueado.",
        imbloqueable=True,
    )


def crear_millalobo() -> Aliado:
    return Aliado(
        nombre="Millalobo", tipo=TIPO_ALIADO, coste=6, fuerza=6,
        descripcion="Señor de los mares de Chiloé. Al entrar, cura 3 a tu castillo y robas 1 carta.",
        habilidades=[
            h.Habilidad("Bendición del mar", "Al entrar, cura 3 a tu castillo.",
                        h.AL_ENTRAR, h.cura_castillo(3)),
            h.Habilidad("Corte real", "Al entrar, roba 1 carta.",
                        h.AL_ENTRAR, h.roba_cartas(1)),
        ],
    )


def crear_caicai_vilu() -> Aliado:
    return Aliado(
        nombre="Cai-Cai Vilú", tipo=TIPO_ALIADO, coste=7, fuerza=7,
        descripcion="Serpiente de las aguas. Al entrar, daña 3 al castillo rival.",
        habilidades=[h.Habilidad(
            "Maremoto", "Al entrar, daña 3 al castillo rival.",
            h.AL_ENTRAR, h.dana_castillo_rival(3))],
    )


def crear_trentren_vilu() -> Aliado:
    return Aliado(
        nombre="Tren-Tren Vilú", tipo=TIPO_ALIADO, coste=7, fuerza=7,
        descripcion="Serpiente de la tierra, protectora de los hombres. Al entrar, cura 4 a tu castillo.",
        habilidades=[h.Habilidad(
            "Alzar los cerros", "Al entrar, cura 4 a tu castillo.",
            h.AL_ENTRAR, h.cura_castillo(4))],
    )


# --- Talismanes ----------------------------------------------------------------

def crear_machitun() -> Carta:
    return Carta(
        nombre="Machitún", tipo=TIPO_TALISMAN, coste=2,
        descripcion="Rito de sanación de la machi. Cura 4 a tu castillo.",
        habilidades=[h.Habilidad(
            "Sanación", "Cura 4 a tu castillo.",
            h.AL_JUGAR, h.cura_castillo(4))],
    )


def crear_nguillatun() -> Carta:
    return Carta(
        nombre="Nguillatún", tipo=TIPO_TALISMAN, coste=2,
        descripcion="Ceremonia de rogativa. Roba 2 cartas.",
        habilidades=[h.Habilidad(
            "Rogativa", "Roba 2 cartas.",
            h.AL_JUGAR, h.roba_cartas(2))],
    )


def crear_kalku() -> Carta:
    return Carta(
        nombre="Maldición del Kalku", tipo=TIPO_TALISMAN, coste=3,
        descripcion="Brujería oscura. Destruye un aliado rival de fuerza 3 o menos.",
        habilidades=[h.Habilidad(
            "Brujería", "Destruye un aliado rival de fuerza 3 o menos.",
            h.AL_JUGAR, h.destruye_aliado_debil(3), objetivo=h.OBJ_ALIADO_RIVAL)],
    )


def crear_erupcion() -> Carta:
    return Carta(
        nombre="Erupción del Villarrica", tipo=TIPO_TALISMAN, coste=4,
        descripcion="La furia del volcán. Daña 3 al castillo rival.",
        habilidades=[h.Habilidad(
            "Furia volcánica", "Daña 3 al castillo rival.",
            h.AL_JUGAR, h.dana_castillo_rival(3))],
    )


def crear_bendicion_pincoya() -> Carta:
    return Carta(
        nombre="Bendición de la Pincoya", tipo=TIPO_TALISMAN, coste=2,
        descripcion="Un aliado tuyo gana +2 de fuerza permanente.",
        habilidades=[h.Habilidad(
            "Marea alta", "Un aliado tuyo gana +2 de fuerza permanente.",
            h.AL_JUGAR, h.modifica_fuerza(2), objetivo=h.OBJ_ALIADO_PROPIO)],
    )


def crear_niebla_caleuche() -> Carta:
    return Carta(
        nombre="Niebla del Caleuche", tipo=TIPO_TALISMAN, coste=3,
        descripcion="Una bruma sobrenatural cubre el campo. Este turno el rival no puede bloquear.",
        habilidades=[h.Habilidad(
            "Bruma", "Este turno el rival no puede bloquear.",
            h.AL_JUGAR, h.impide_bloqueos())],
    )


# --- Armas ---------------------------------------------------------------------

def crear_lanza_colihue() -> Carta:
    return Carta(
        nombre="Lanza de Colihue", tipo=TIPO_ARMA, coste=2,
        descripcion="Arma mapuche. Un aliado tuyo gana +2 de fuerza permanente.",
        habilidades=[h.Habilidad(
            "Equipar", "Un aliado tuyo gana +2 de fuerza permanente.",
            h.AL_JUGAR, h.modifica_fuerza(2), objetivo=h.OBJ_ALIADO_PROPIO)],
    )


def crear_cuchillo_machi() -> Carta:
    return Carta(
        nombre="Cuchillo de la Machi", tipo=TIPO_ARMA, coste=1,
        descripcion="Hoja ceremonial. Un aliado tuyo gana +1 de fuerza permanente.",
        habilidades=[h.Habilidad(
            "Equipar", "Un aliado tuyo gana +1 de fuerza permanente.",
            h.AL_JUGAR, h.modifica_fuerza(1), objetivo=h.OBJ_ALIADO_PROPIO)],
    )


def crear_mazo_basico() -> list[Carta]:
    """Mazo de 40 cartas: 14 oros, 18 aliados, 6 talismanes, 2 armas."""
    mazo: list[Carta] = [crear_oro() for _ in range(14)]
    aliados = [
        crear_colocolo(), crear_colocolo(),
        crear_chonchon(), crear_chonchon(),
        crear_pincoya(), crear_alicanto(), crear_alicanto(),
        crear_fiura(), crear_trauco(), crear_trauco(),
        crear_peuchen(), crear_cuero(),
        crear_basilisco(), crear_invunche(),
        crear_camahueto(), crear_caleuche(),
        crear_millalobo(),
        crear_caicai_vilu(),
    ]
    talismanes = [
        crear_machitun(), crear_nguillatun(), crear_kalku(),
        crear_erupcion(), crear_bendicion_pincoya(), crear_niebla_caleuche(),
    ]
    armas = [crear_lanza_colihue(), crear_cuchillo_machi()]
    mazo.extend(aliados)
    mazo.extend(talismanes)
    mazo.extend(armas)
    return mazo
