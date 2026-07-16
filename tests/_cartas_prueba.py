"""Cartas de prueba para los tests del motor.

Reemplazan a las antiguas cartas base (`datos_cartas.py`, eliminadas al pasar a
la colección importada como única fuente). Reproducen exactamente los stats y
habilidades que los tests esperan, construidas sobre `cartas` + `habilidades`.
"""

from __future__ import annotations

from criatures_tcg.cartas import (Aliado, Arma, Carta, Totem, TIPO_ALIADO,
                                  TIPO_ARMA, TIPO_TALISMAN, TIPO_TOTEM, crear_oro)
from criatures_tcg import habilidades as h

RAZA_BESTIA = "Bestia"
RAZA_ESPIRITU = "Espíritu"
RAZA_SERPIENTE = "Serpiente"

__all__ = ["crear_oro"]


def crear_cuero() -> Aliado:
    return Aliado(nombre="El Cuero", tipo=TIPO_ALIADO, coste=3, fuerza=3,
                  raza=RAZA_BESTIA, descripcion="Manta carnívora de los lagos.")


def crear_caicai_vilu() -> Aliado:
    return Aliado(
        nombre="Cai-Cai Vilú", tipo=TIPO_ALIADO, coste=7, fuerza=7, raza=RAZA_SERPIENTE,
        descripcion="Serpiente de las aguas. Al entrar, el castillo rival bota 3 cartas.",
        habilidades=[h.Habilidad("Maremoto", "Al entrar, el castillo rival bota 3 cartas.",
                                 h.AL_ENTRAR, h.dana_castillo_rival(3))])


def crear_colocolo() -> Aliado:
    return Aliado(
        nombre="Colo Colo", tipo=TIPO_ALIADO, coste=1, fuerza=1, raza=RAZA_BESTIA,
        descripcion="Ser nacido de un huevo de gallo. Al morir, robas 1 carta.",
        habilidades=[h.Habilidad("Último aliento", "Al morir, roba 1 carta.",
                                 h.AL_MORIR, h.roba_cartas(1))])


def crear_alicanto() -> Aliado:
    return Aliado(
        nombre="Alicanto", tipo=TIPO_ALIADO, coste=2, fuerza=2, raza=RAZA_BESTIA,
        descripcion="Ave que se alimenta de oro. Al entrar, robas 1 carta.",
        habilidades=[h.Habilidad("Rastro dorado", "Al entrar, roba 1 carta.",
                                 h.AL_ENTRAR, h.roba_cartas(1))])


def crear_pincoya() -> Aliado:
    return Aliado(
        nombre="Pincoya", tipo=TIPO_ALIADO, coste=2, fuerza=1, raza=RAZA_ESPIRITU,
        descripcion="Espíritu del mar. Al entrar, recupera 2 cartas a tu castillo.",
        habilidades=[h.Habilidad("Danza de la abundancia",
                                 "Al entrar, recupera 2 cartas a tu castillo.",
                                 h.AL_ENTRAR, h.recupera_castillo(2))])


def crear_fiura() -> Aliado:
    return Aliado(
        nombre="Fiura", tipo=TIPO_ALIADO, coste=2, fuerza=2, raza=RAZA_ESPIRITU,
        descripcion="Aliento maldito. Al entrar, un aliado rival pierde 1 de fuerza.",
        habilidades=[h.Habilidad("Aliento maldito", "Al entrar, un aliado rival pierde 1 de fuerza.",
                                 h.AL_ENTRAR, h.modifica_fuerza(-1), objetivo=h.OBJ_ALIADO_RIVAL)])


def crear_camahueto() -> Aliado:
    return Aliado(
        nombre="Camahueto", tipo=TIPO_ALIADO, coste=5, fuerza=4, raza=RAZA_BESTIA,
        descripcion="Ternero unicornio. Al atacar, gana +1 de fuerza permanente.",
        habilidades=[h.Habilidad("Embestida", "Al atacar, gana +1 de fuerza permanente.",
                                 h.AL_ATACAR, h.gana_fuerza_propia(1))])


def crear_machitun() -> Carta:
    return Carta(
        nombre="Machitún", tipo=TIPO_TALISMAN, coste=2,
        descripcion="Rito de sanación. Recupera 4 cartas de tu cementerio a tu castillo.",
        habilidades=[h.Habilidad("Sanación", "Recupera 4 cartas a tu castillo.",
                                 h.AL_JUGAR, h.recupera_castillo(4))])


def crear_kalku() -> Carta:
    return Carta(
        nombre="Maldición del Kalku", tipo=TIPO_TALISMAN, coste=3,
        descripcion="Destruye un aliado rival de fuerza 3 o menos.",
        habilidades=[h.Habilidad("Brujería", "Destruye un aliado rival de fuerza 3 o menos.",
                                 h.AL_JUGAR, h.destruye_aliado_debil(3), objetivo=h.OBJ_ALIADO_RIVAL)])


def crear_nguillatun() -> Carta:
    return Carta(
        nombre="Nguillatún", tipo=TIPO_TALISMAN, coste=2,
        descripcion="Ceremonia de rogativa. Roba 2 cartas.",
        habilidades=[h.Habilidad("Rogativa", "Roba 2 cartas.", h.AL_JUGAR, h.roba_cartas(2))])


def crear_trafuca() -> Carta:
    return Carta(
        nombre="Trafuca", tipo=TIPO_TALISMAN, coste=2,
        descripcion="Anula la carta que tu rival acaba de jugar.",
        habilidades=[h.Habilidad("Anulación", "Anula la carta que tu rival acaba de jugar.",
                                 h.ANULACION, h.sin_efecto)])


def crear_soplo_olvido() -> Carta:
    return Carta(
        nombre="Soplo del Olvido", tipo=TIPO_TALISMAN, coste=3,
        descripcion="Envía a la Remoción un aliado rival de fuerza 3 o menos.",
        habilidades=[h.Habilidad("Olvido", "Envía a la Remoción un aliado rival de fuerza 3 o menos.",
                                 h.AL_JUGAR, h.remueve_aliado_debil(3), objetivo=h.OBJ_ALIADO_RIVAL)])


def crear_cuchillo_machi() -> Arma:
    return Arma(nombre="Cuchillo de la Machi", tipo=TIPO_ARMA, coste=1, bono_fuerza=1,
                descripcion="El portador gana +1 de fuerza mientras la porte.")


def crear_totem_bestia() -> Totem:
    return Totem(nombre="Tótem de la Bestia", tipo=TIPO_TOTEM, coste=3,
                 descripcion="Tus aliados Bestia ganan +1 de fuerza.",
                 bono_continuo={"fuerza_aliados": 1, "raza": RAZA_BESTIA})


def crear_mazo_prueba() -> list:
    """Mazo de 50 cartas para pruebas de partida completa (17 oros + 33 cartas)."""
    mazo: list = [crear_oro() for _ in range(17)]
    aliados = ([crear_cuero() for _ in range(5)] + [crear_colocolo() for _ in range(4)]
               + [crear_alicanto() for _ in range(3)] + [crear_pincoya() for _ in range(3)]
               + [crear_fiura() for _ in range(3)] + [crear_camahueto() for _ in range(3)]
               + [crear_caicai_vilu() for _ in range(3)])           # 24
    talismanes = [crear_machitun(), crear_kalku(), crear_nguillatun(),
                  crear_soplo_olvido(), crear_trafuca()]            # 5
    armas = [crear_cuchillo_machi(), crear_cuchillo_machi()]        # 2
    totems = [crear_totem_bestia(), crear_totem_bestia()]          # 2
    mazo.extend(aliados + talismanes + armas + totems)
    return mazo
