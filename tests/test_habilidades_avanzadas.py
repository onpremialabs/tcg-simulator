"""Pruebas de las mecánicas avanzadas (spec 007): reducción de coste,
agrupar recurso, rebote y robo de control."""

import unittest

from criatures_tcg.cartas import Aliado, Carta, TIPO_ALIADO, crear_oro
from criatures_tcg.controladores import ControladorIA
from criatures_tcg import habilidades as h
from criatures_tcg.jugador import Jugador
from criatures_tcg.motor import Motor
from criatures_tcg.vocabulario import extraer_reduccion, parsear_tolerante


def motor_simple(castillo=12):
    j1 = Jugador("A", [crear_oro() for _ in range(castillo)], ControladorIA())
    j2 = Jugador("B", [crear_oro() for _ in range(castillo)], ControladorIA())
    return Motor(j1, j2, silencioso=True), j1, j2


class TestReduccionCoste(unittest.TestCase):
    def _jugador(self):
        return Jugador("A", [crear_oro() for _ in range(10)], ControladorIA())

    def test_por_raza(self):
        j = self._jugador()
        j.linea_defensa += [Aliado("E1", TIPO_ALIADO, fuerza=1, raza="Eterno"),
                            Aliado("E2", TIPO_ALIADO, fuerza=1, raza="Eterno"),
                            Aliado("E3", TIPO_ALIADO, fuerza=1, raza="Eterno")]
        carta = Aliado("Caro", TIPO_ALIADO, coste=5, fuerza=6, raza="Eterno",
                       reduccion_coste={"cantidad": 1, "por_raza": "Eterno"})
        self.assertEqual(j.coste_de(carta), 2)  # 5 - 3 Eternos

    def test_sin_criterio_no_reduce(self):
        j = self._jugador()
        carta = Aliado("Caro", TIPO_ALIADO, coste=5, fuerza=6, raza="Eterno",
                       reduccion_coste={"cantidad": 1, "por_raza": "Eterno"})
        self.assertEqual(j.coste_de(carta), 5)  # sin Eternos propios

    def test_piso_cero(self):
        j = self._jugador()
        carta = Carta("Gratis", "Talismán", coste=3,
                      reduccion_coste={"cantidad": 5, "por": "mano"})
        j.mano = [crear_oro() for _ in range(4)]  # 4*5 = 20 de reducción
        self.assertEqual(j.coste_de(carta), 0)  # nunca negativo

    def test_condicional_por_raza(self):
        j = self._jugador()
        carta = Carta("Cond", "Talismán", coste=4,
                      reduccion_coste={"cantidad": 2, "si_raza": "Héroe"})
        self.assertEqual(j.coste_de(carta), 4)  # sin Héroes
        j.linea_defensa.append(Aliado("H", TIPO_ALIADO, fuerza=1, raza="Héroe"))
        self.assertEqual(j.coste_de(carta), 2)  # con un Héroe

    def test_hace_pagable_una_carta_cara(self):
        motor, j1, _ = motor_simple()
        j1.linea_defensa += [Aliado(f"E{i}", TIPO_ALIADO, fuerza=1, raza="Eterno")
                             for i in range(3)]
        j1.reserva_oro = [crear_oro(), crear_oro()]  # solo 2 de Oro
        carta = Aliado("Titán", TIPO_ALIADO, coste=5, fuerza=8, raza="Eterno",
                       reduccion_coste={"cantidad": 1, "por_raza": "Eterno"})
        j1.mano.append(carta)
        self.assertTrue(motor.puede_pagar(j1, carta))  # coste efectivo 2 <= 2


class TestAgruparRecurso(unittest.TestCase):
    def test_agrupa_devuelve_oro_a_la_reserva(self):
        motor, j1, _ = motor_simple()
        j1.oro_pagado = [crear_oro() for _ in range(3)]
        h.agrupa_recurso(2)(motor, j1, None, None)
        self.assertEqual(len(j1.reserva_oro), 2)
        self.assertEqual(len(j1.oro_pagado), 1)

    def test_agrupa_sin_oro_pagado_no_falla(self):
        motor, j1, _ = motor_simple()
        h.agrupa_recurso(2)(motor, j1, None, None)
        self.assertEqual(len(j1.reserva_oro), 0)


class TestReboteYRobo(unittest.TestCase):
    def test_rebote_devuelve_a_la_mano(self):
        motor, j1, j2 = motor_simple()
        victima = Aliado("V", TIPO_ALIADO, fuerza=4)
        j2.linea_defensa.append(victima)
        h.rebota_objetivo()(motor, j1, None, victima)
        self.assertIn(victima, j2.mano)
        self.assertNotIn(victima, j2.aliados)

    def test_robo_de_control_cambia_de_bando(self):
        motor, j1, j2 = motor_simple()
        victima = Aliado("V", TIPO_ALIADO, fuerza=4)
        j2.linea_defensa.append(victima)
        h.roba_control()(motor, j1, None, victima)
        self.assertIn(victima, j1.linea_defensa)
        self.assertNotIn(victima, j2.aliados)
        self.assertTrue(victima.mareo)  # entra mareado bajo el nuevo control

    def test_etiquetas(self):
        self.assertEqual(h.agrupa_recurso(1).etiqueta, "agrupar")
        self.assertEqual(h.rebota_objetivo().etiqueta, "rebote")
        self.assertEqual(h.roba_control().etiqueta, "robar_control")


class TestExtractorAvanzado(unittest.TestCase):
    def test_reduccion_por_raza(self):
        r = extraer_reduccion("Cuando juegues esta carta, reduce su coste en 1 "
                              "por cada Eterno que controles.")
        self.assertEqual(r, {"cantidad": 1, "por_raza": "Eterno"})

    def test_reduccion_por_aliados(self):
        r = extraer_reduccion("reduce su coste en 1 por cada Aliado que controles")
        self.assertEqual(r, {"cantidad": 1, "por": "aliados"})

    def test_reduccion_condicional_ambos_ordenes(self):
        a = extraer_reduccion("reduce su coste en 2 si controlas Héroes")
        b = extraer_reduccion("si controlas Héroes, reduce su coste en 2")
        self.assertEqual(a, {"cantidad": 2, "si_raza": "Héroe"})
        self.assertEqual(b, {"cantidad": 2, "si_raza": "Héroe"})

    def test_reduccion_dependiente_del_rival(self):
        # La spec 008 ya soporta la reducción por Cementerio rival.
        r = extraer_reduccion("reduce su coste en 1 por cada carta en el "
                              "Cementerio del jugador objetivo")
        self.assertEqual(r, {"por_cementerio_rival": 1})

    def test_agrupar_desde_texto(self):
        r = parsear_tolerante("Cuando entra en juego, agrupa hasta 4 Oros objetivos.")
        etqs = [getattr(x.efecto, "etiqueta", None) for x in r["habilidades"]]
        self.assertIn("agrupar", etqs)

    def test_robo_desde_texto(self):
        r = parsear_tolerante("Cuando entra en juego, ganas el control del Aliado objetivo.")
        etqs = [getattr(x.efecto, "etiqueta", None) for x in r["habilidades"]]
        self.assertIn("robar_control", etqs)

    def test_reduccion_se_expone_en_parseo(self):
        r = parsear_tolerante("Única, inmunidad. Cuando juegues esta carta, "
                              "reduce su coste en 1 por cada Eterno que controles.")
        self.assertEqual(r["reduccion_coste"], {"cantidad": 1, "por_raza": "Eterno"})


class TestIAValoraAvanzadas(unittest.TestCase):
    def test_no_agrupa_sin_oro_pagado(self):
        motor, j1, _ = motor_simple()
        ia = j1.controlador
        hab = h.Habilidad("Ag", "", h.AL_JUGAR, h.agrupa_recurso(2))
        self.assertFalse(ia._habilidad_util(motor, j1, hab))
        j1.oro_pagado.append(crear_oro())
        self.assertTrue(ia._habilidad_util(motor, j1, hab))

    def test_no_roba_control_sin_objetivo(self):
        motor, j1, j2 = motor_simple()
        ia = j1.controlador
        hab = h.Habilidad("Ro", "", h.AL_ENTRAR, h.roba_control(),
                          objetivo=h.OBJ_ALIADO_RIVAL)
        self.assertFalse(ia._habilidad_util(motor, j1, hab))
        j2.linea_defensa.append(Aliado("V", TIPO_ALIADO, fuerza=3))
        self.assertTrue(ia._habilidad_util(motor, j1, hab))


if __name__ == "__main__":
    unittest.main()
