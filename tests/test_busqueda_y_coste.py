"""Pruebas de la spec 008: búsqueda/tutor en el Castillo y reducciones de
coste dependientes del rival y del historial del turno."""

import unittest

from criatures_tcg.cartas import (Aliado, Carta, Totem, TIPO_ALIADO, TIPO_TOTEM,
                                  crear_oro)
from criatures_tcg.controladores import ControladorIA
from criatures_tcg import habilidades as h
from criatures_tcg.jugador import Jugador
from criatures_tcg.motor import Motor
from criatures_tcg.vocabulario import extraer_reduccion, parsear_tolerante


def motor_simple(castillo=12):
    j1 = Jugador("A", [crear_oro() for _ in range(castillo)], ControladorIA())
    j2 = Jugador("B", [crear_oro() for _ in range(castillo)], ControladorIA())
    return Motor(j1, j2, silencioso=True), j1, j2


class TestBusqueda(unittest.TestCase):
    def test_busca_totem_lo_sube_a_la_mano(self):
        motor, j1, _ = motor_simple(castillo=0)
        totem = Totem("Ídolo", TIPO_TOTEM)
        j1.castillo = [crear_oro(), totem, crear_oro()]
        h.busca_en_castillo("totem")(motor, j1, None, None)
        self.assertIn(totem, j1.mano)
        self.assertNotIn(totem, j1.castillo)

    def test_busca_cualquiera_sube_una(self):
        motor, j1, _ = motor_simple(castillo=0)
        j1.castillo = [crear_oro() for _ in range(4)]
        h.busca_en_castillo(None)(motor, j1, None, None)
        self.assertEqual(len(j1.mano), 1)
        self.assertEqual(len(j1.castillo), 3)

    def test_sin_coincidencias_no_falla(self):
        motor, j1, _ = motor_simple(castillo=0)
        j1.castillo = [crear_oro(), crear_oro()]
        h.busca_en_castillo("totem")(motor, j1, None, None)  # no hay Tótems
        self.assertEqual(len(j1.mano), 0)
        self.assertEqual(len(j1.castillo), 2)

    def test_baraja_el_castillo(self):
        motor, j1, _ = motor_simple(castillo=0)
        # Castillo con orden reconocible; tras buscar debe quedar barajado.
        j1.castillo = [Carta(f"C{i}", "Talismán") for i in range(30)]
        antes = [c.nombre for c in j1.castillo]
        h.busca_en_castillo(None)(motor, j1, None, None)
        despues = [c.nombre for c in j1.castillo]
        self.assertNotEqual(antes[:-1], despues)  # el orden cambió (barajado)

    def test_ia_elige_el_aliado_mas_fuerte(self):
        motor, j1, _ = motor_simple(castillo=0)
        debil = Aliado("Débil", TIPO_ALIADO, fuerza=2)
        fuerte = Aliado("Fuerte", TIPO_ALIADO, fuerza=9)
        j1.castillo = [crear_oro(), debil, fuerte]
        h.busca_en_castillo("aliado")(motor, j1, None, None)
        self.assertIn(fuerte, j1.mano)


class TestReduccionAvanzada(unittest.TestCase):
    def test_por_cementerio_rival(self):
        motor, j1, j2 = motor_simple()
        j2.cementerio = [crear_oro() for _ in range(4)]
        carta = Carta("X", "Talismán", coste=6,
                      reduccion_coste={"por_cementerio_rival": 1})
        self.assertEqual(j1.coste_de(carta), 2)  # 6 - 4

    def test_si_jugaste_raza_este_turno(self):
        motor, j1, _ = motor_simple()
        carta = Aliado("X", TIPO_ALIADO, coste=5, raza="Eterno",
                       reduccion_coste={"cantidad": 2, "si_jugaste_raza": "Eterno"})
        self.assertEqual(j1.coste_de(carta), 5)  # aún no se jugó ningún Eterno
        motor.razas_jugadas_turno.add("Eterno")
        self.assertEqual(j1.coste_de(carta), 3)  # 5 - 2

    def test_umbral_de_mano(self):
        motor, j1, _ = motor_simple()
        carta = Carta("X", "Talismán", coste=4,
                      reduccion_coste={"si_mano_max": 4, "cantidad": 2})
        j1.mano = [crear_oro() for _ in range(3)]  # 3 <= 4
        self.assertEqual(j1.coste_de(carta), 2)
        j1.mano = [crear_oro() for _ in range(5)]  # 5 > 4
        self.assertEqual(j1.coste_de(carta), 4)

    def test_sin_motor_no_falla(self):
        # Un jugador fuera de partida evalúa las formas dependientes como 0.
        j = Jugador("Solo", [crear_oro()], ControladorIA())
        carta = Carta("X", "Talismán", coste=3,
                      reduccion_coste={"por_cementerio_rival": 1})
        self.assertEqual(j.coste_de(carta), 3)


class TestExtractor008(unittest.TestCase):
    def test_extrae_busqueda_por_tipo(self):
        r = parsear_tolerante("Cuando entra en juego, busca un Tótem en tu "
                              "Castillo y ponlo en tu Mano.")
        etqs = [getattr(x.efecto, "etiqueta", None) for x in r["habilidades"]]
        self.assertIn("buscar", etqs)

    def test_reduccion_cementerio_rival(self):
        r = extraer_reduccion("reduce su coste en 1 por cada carta en el "
                              "Cementerio del jugador objetivo")
        self.assertEqual(r, {"por_cementerio_rival": 1})

    def test_reduccion_si_jugaste_raza(self):
        r = extraer_reduccion("reduce su coste en 2 si jugaste Eternos este turno")
        self.assertEqual(r, {"cantidad": 2, "si_jugaste_raza": "Eterno"})

    def test_reduccion_umbral_mano(self):
        r = extraer_reduccion("si tienes 4 o menos cartas en tu Mano, reduce su coste en 2")
        self.assertEqual(r, {"si_mano_max": 4, "cantidad": 2})


class TestArmasYTotemsConHabilidad(unittest.TestCase):
    def test_arma_conserva_su_habilidad_extraida(self):
        # Regresión: las Armas/Tótems perdían sus habilidades al crearse.
        from criatures_tcg.coleccion import Coleccion
        col = Coleccion()
        con_busqueda = [n for n in col.importadas
                        if any(getattr(hh.efecto, "etiqueta", None) == "buscar"
                               for hh in col.crear_carta(n).habilidades)]
        self.assertGreaterEqual(len(con_busqueda), 4)


if __name__ == "__main__":
    unittest.main()
