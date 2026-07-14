"""Base de datos de cartas: criaturas y hechicería de la mitología chilena.

Cada función `crear_*` devuelve una instancia nueva, porque las cartas
mutan durante la partida (bonos, anexos, mareo).

Razas en uso: Bestia, Espíritu, Brujo y Serpiente.
"""

from __future__ import annotations

from .cartas import Aliado, Arma, Carta, Totem, TIPO_ALIADO, TIPO_ARMA, TIPO_TALISMAN, TIPO_TOTEM, crear_oro
from . import habilidades as h

RAZA_BESTIA = "Bestia"
RAZA_ESPIRITU = "Espíritu"
RAZA_BRUJO = "Brujo"
RAZA_SERPIENTE = "Serpiente"


# --- Aliados -----------------------------------------------------------------

def crear_colocolo() -> Aliado:
    return Aliado(
        nombre="Colo Colo", tipo=TIPO_ALIADO, coste=1, fuerza=1, raza=RAZA_BESTIA,
        descripcion="Ser nacido de un huevo de gallo. Al morir, robas 1 carta.",
        habilidades=[h.Habilidad(
            "Último aliento", "Al morir, roba 1 carta.",
            h.AL_MORIR, h.roba_cartas(1))],
    )


def crear_chonchon() -> Aliado:
    return Aliado(
        nombre="Chonchón", tipo=TIPO_ALIADO, coste=1, fuerza=1, raza=RAZA_BRUJO,
        descripcion="Cabeza alada de brujo. Al atacar, el castillo rival bota 1 carta.",
        habilidades=[h.Habilidad(
            "Mal agüero", "Al atacar, el castillo rival bota 1 carta.",
            h.AL_ATACAR, h.dana_castillo_rival(1))],
    )


def crear_pincoya() -> Aliado:
    return Aliado(
        nombre="Pincoya", tipo=TIPO_ALIADO, coste=2, fuerza=1, raza=RAZA_ESPIRITU,
        descripcion="Espíritu de la abundancia del mar. Al entrar, recuperas 2 cartas "
                    "de tu cementerio a tu castillo.",
        habilidades=[h.Habilidad(
            "Danza de la abundancia", "Al entrar, recupera 2 cartas a tu castillo.",
            h.AL_ENTRAR, h.recupera_castillo(2))],
    )


def crear_alicanto() -> Aliado:
    return Aliado(
        nombre="Alicanto", tipo=TIPO_ALIADO, coste=2, fuerza=2, raza=RAZA_BESTIA,
        descripcion="Ave que se alimenta de oro. Al entrar, robas 1 carta.",
        habilidades=[h.Habilidad(
            "Rastro dorado", "Al entrar, roba 1 carta.",
            h.AL_ENTRAR, h.roba_cartas(1))],
    )


def crear_fiura() -> Aliado:
    return Aliado(
        nombre="Fiura", tipo=TIPO_ALIADO, coste=2, fuerza=2, raza=RAZA_ESPIRITU,
        descripcion="Criatura del bosque de aliento maldito. Al entrar, un aliado rival "
                    "pierde 1 de fuerza.",
        habilidades=[h.Habilidad(
            "Aliento maldito", "Al entrar, un aliado rival pierde 1 de fuerza.",
            h.AL_ENTRAR, h.modifica_fuerza(-1), objetivo=h.OBJ_ALIADO_RIVAL)],
    )


def crear_trauco() -> Aliado:
    return Aliado(
        nombre="Trauco", tipo=TIPO_ALIADO, coste=3, fuerza=3, raza=RAZA_ESPIRITU,
        descripcion="Duende embaucador de Chiloé. Al atacar, el rival descarta 1 carta al azar.",
        habilidades=[h.Habilidad(
            "Embrujo", "Al atacar, el rival descarta 1 carta al azar.",
            h.AL_ATACAR, h.rival_descarta(1))],
    )


def crear_peuchen() -> Aliado:
    return Aliado(
        nombre="Peuchén", tipo=TIPO_ALIADO, coste=3, fuerza=2, raza=RAZA_BESTIA,
        descripcion="Serpiente voladora que bebe sangre. Al atacar, recuperas 1 carta "
                    "de tu cementerio a tu castillo.",
        habilidades=[h.Habilidad(
            "Drenar vida", "Al atacar, recupera 1 carta a tu castillo.",
            h.AL_ATACAR, h.recupera_castillo(1))],
    )


def crear_cuero() -> Aliado:
    return Aliado(
        nombre="El Cuero", tipo=TIPO_ALIADO, coste=3, fuerza=3, raza=RAZA_BESTIA,
        descripcion="Manta carnívora que acecha en los lagos.",
    )


def crear_basilisco() -> Aliado:
    return Aliado(
        nombre="Basilisco Chilote", tipo=TIPO_ALIADO, coste=4, fuerza=3, raza=RAZA_BESTIA,
        descripcion="Su mirada petrifica. Al entrar, destruye un aliado rival de fuerza 2 o menos.",
        habilidades=[h.Habilidad(
            "Mirada pétrea", "Al entrar, destruye un aliado rival de fuerza 2 o menos.",
            h.AL_ENTRAR, h.destruye_aliado_debil(2), objetivo=h.OBJ_ALIADO_RIVAL)],
    )


def crear_invunche() -> Aliado:
    return Aliado(
        nombre="Invunche", tipo=TIPO_ALIADO, coste=4, fuerza=4, raza=RAZA_BRUJO,
        descripcion="Guardián deforme de la cueva de los brujos. Al morir, el castillo "
                    "rival bota 2 cartas.",
        habilidades=[h.Habilidad(
            "Rencor de la cueva", "Al morir, el castillo rival bota 2 cartas.",
            h.AL_MORIR, h.dana_castillo_rival(2))],
    )


def crear_camahueto() -> Aliado:
    return Aliado(
        nombre="Camahueto", tipo=TIPO_ALIADO, coste=5, fuerza=4, raza=RAZA_BESTIA,
        descripcion="Ternero unicornio de fuerza descomunal. Al atacar, gana +1 de fuerza permanente.",
        habilidades=[h.Habilidad(
            "Embestida", "Al atacar, gana +1 de fuerza permanente.",
            h.AL_ATACAR, h.gana_fuerza_propia(1))],
    )


def crear_caleuche() -> Aliado:
    return Aliado(
        nombre="El Caleuche", tipo=TIPO_ALIADO, coste=5, fuerza=4, raza=RAZA_ESPIRITU,
        descripcion="Buque fantasma tripulado por brujos. No puede ser bloqueado.",
        imbloqueable=True,
    )


def crear_millalobo() -> Aliado:
    return Aliado(
        nombre="Millalobo", tipo=TIPO_ALIADO, coste=6, fuerza=6, raza=RAZA_ESPIRITU,
        descripcion="Señor de los mares de Chiloé. Al entrar, recuperas 3 cartas a tu "
                    "castillo y robas 1 carta.",
        habilidades=[
            h.Habilidad("Bendición del mar", "Al entrar, recupera 3 cartas a tu castillo.",
                        h.AL_ENTRAR, h.recupera_castillo(3)),
            h.Habilidad("Corte real", "Al entrar, roba 1 carta.",
                        h.AL_ENTRAR, h.roba_cartas(1)),
        ],
    )


def crear_caicai_vilu() -> Aliado:
    return Aliado(
        nombre="Cai-Cai Vilú", tipo=TIPO_ALIADO, coste=7, fuerza=7, raza=RAZA_SERPIENTE,
        descripcion="Serpiente de las aguas. Al entrar, el castillo rival bota 3 cartas.",
        habilidades=[h.Habilidad(
            "Maremoto", "Al entrar, el castillo rival bota 3 cartas.",
            h.AL_ENTRAR, h.dana_castillo_rival(3))],
    )


def crear_trentren_vilu() -> Aliado:
    return Aliado(
        nombre="Tren-Tren Vilú", tipo=TIPO_ALIADO, coste=7, fuerza=7, raza=RAZA_SERPIENTE,
        descripcion="Serpiente de la tierra, protectora de los hombres. Al entrar, "
                    "recuperas 4 cartas de tu cementerio a tu castillo.",
        habilidades=[h.Habilidad(
            "Alzar los cerros", "Al entrar, recupera 4 cartas a tu castillo.",
            h.AL_ENTRAR, h.recupera_castillo(4))],
    )


# --- Talismanes ----------------------------------------------------------------

def crear_machitun() -> Carta:
    return Carta(
        nombre="Machitún", tipo=TIPO_TALISMAN, coste=2,
        descripcion="Rito de sanación de la machi. Recupera 4 cartas de tu cementerio "
                    "a tu castillo.",
        habilidades=[h.Habilidad(
            "Sanación", "Recupera 4 cartas a tu castillo.",
            h.AL_JUGAR, h.recupera_castillo(4))],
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
        descripcion="La furia del volcán. El castillo rival bota 3 cartas.",
        habilidades=[h.Habilidad(
            "Furia volcánica", "El castillo rival bota 3 cartas.",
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


def crear_soplo_olvido() -> Carta:
    return Carta(
        nombre="Soplo del Olvido", tipo=TIPO_TALISMAN, coste=3,
        descripcion="El viento borra la memoria del mundo. Envía a la Remoción un "
                    "aliado rival de fuerza 3 o menos (no muere: no dispara 'al morir').",
        habilidades=[h.Habilidad(
            "Olvido", "Envía a la Remoción un aliado rival de fuerza 3 o menos.",
            h.AL_JUGAR, h.remueve_aliado_debil(3), objetivo=h.OBJ_ALIADO_RIVAL)],
    )


def crear_trafuca() -> Carta:
    return Carta(
        nombre="Trafuca", tipo=TIPO_TALISMAN, coste=2,
        descripcion="Engaño chilote. Anula la carta que tu rival acaba de jugar: "
                    "va al Cementerio sin efecto.",
        habilidades=[h.Habilidad(
            "Anulación", "Anula la carta que tu rival acaba de jugar.",
            h.ANULACION, h.sin_efecto)],
    )


# --- Armas (se anexan a un portador) ----------------------------------------------

def crear_lanza_colihue() -> Arma:
    return Arma(
        nombre="Lanza de Colihue", tipo=TIPO_ARMA, coste=2, bono_fuerza=2,
        descripcion="Arma mapuche. El portador gana +2 de fuerza mientras la porte.",
    )


def crear_cuchillo_machi() -> Arma:
    return Arma(
        nombre="Cuchillo de la Machi", tipo=TIPO_ARMA, coste=1, bono_fuerza=1,
        descripcion="Hoja ceremonial. El portador gana +1 de fuerza mientras la porte.",
    )


# --- Tótems (Línea de Apoyo, efectos continuos) ------------------------------------

def crear_totem_bestia() -> Totem:
    return Totem(
        nombre="Tótem de la Bestia", tipo=TIPO_TOTEM, coste=3,
        descripcion="Altar tallado en alerce. Tus aliados Bestia ganan +1 de fuerza.",
        bono_continuo={"fuerza_aliados": 1, "raza": RAZA_BESTIA},
    )


def crear_altar_espiritus() -> Totem:
    return Totem(
        nombre="Altar de los Espíritus", tipo=TIPO_TOTEM, coste=3,
        descripcion="Círculo de piedras junto al mar. Tus aliados Espíritu ganan +1 de fuerza.",
        bono_continuo={"fuerza_aliados": 1, "raza": RAZA_ESPIRITU},
    )


def crear_mazo_basico() -> list[Carta]:
    """Mazo (Castillo) de 50 cartas: 17 oros, 22 aliados, 7 talismanes,
    2 armas y 2 tótems."""
    mazo: list[Carta] = [crear_oro() for _ in range(17)]
    aliados = [
        crear_colocolo(), crear_colocolo(),
        crear_chonchon(), crear_chonchon(),
        crear_pincoya(), crear_pincoya(),
        crear_alicanto(), crear_alicanto(),
        crear_fiura(), crear_fiura(),
        crear_trauco(), crear_trauco(),
        crear_peuchen(), crear_peuchen(),
        crear_cuero(), crear_cuero(),
        crear_basilisco(), crear_invunche(),
        crear_camahueto(), crear_caleuche(),
        crear_millalobo(), crear_caicai_vilu(),
    ]
    talismanes = [
        crear_machitun(), crear_nguillatun(), crear_kalku(),
        crear_erupcion(), crear_bendicion_pincoya(), crear_niebla_caleuche(),
        crear_trafuca(),
    ]
    armas = [crear_lanza_colihue(), crear_cuchillo_machi()]
    totems = [crear_totem_bestia(), crear_altar_espiritus()]
    mazo.extend(aliados)
    mazo.extend(talismanes)
    mazo.extend(armas)
    mazo.extend(totems)
    return mazo
