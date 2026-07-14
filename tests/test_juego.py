"""Pruebas del motor bajo las reglas oficiales, las habilidades y el árbol."""

import random
import unittest

from criatures_tcg.arbol_habilidades import Perfil
from criatures_tcg.cartas import crear_oro
from criatures_tcg.controladores import ControladorIA
from criatures_tcg.datos_cartas import (
    RAZA_BESTIA,
    crear_alicanto,
    crear_caicai_vilu,
    crear_colocolo,
    crear_cuchillo_machi,
    crear_cuero,
    crear_fiura,
    crear_machitun,
    crear_mazo_basico,
    crear_pincoya,
    crear_totem_bestia,
)
from criatures_tcg.jugador import Jugador
from criatures_tcg.motor import Motor


def partida_ia_vs_ia(semilla: int = 1) -> Motor:
    random.seed(semilla)
    j1 = Jugador("IA 1", crear_mazo_basico(), ControladorIA())
    j2 = Jugador("IA 2", crear_mazo_basico(), ControladorIA())
    motor = Motor(j1, j2, silencioso=True)
    motor.jugar_partida()
    return motor


def motor_simple(castillo_cartas: int = 10):
    """Dos jugadores con castillos de relleno, sin barajar ni robar."""
    j1 = Jugador("A", [crear_oro() for _ in range(castillo_cartas)], ControladorIA())
    j2 = Jugador("B", [crear_oro() for _ in range(castillo_cartas)], ControladorIA())
    return Motor(j1, j2, silencioso=True), j1, j2


class TestCastilloEsElMazo(unittest.TestCase):
    def test_dano_bota_cartas_al_cementerio(self):
        motor, j1, _ = motor_simple(castillo_cartas=10)
        motor.dana_castillo(j1, 3)
        self.assertEqual(len(j1.castillo), 7)
        self.assertEqual(len(j1.cementerio), 3)

    def test_pierde_con_castillo_vacio(self):
        motor, j1, j2 = motor_simple(castillo_cartas=2)
        motor.dana_castillo(j1, 5)  # más daño que cartas
        self.assertFalse(j1.esta_vivo())
        self.assertTrue(motor._revisar_fin())
        self.assertIs(motor.ganador, j2)

    def test_preparacion_oficial(self):
        jugador = Jugador("X", crear_mazo_basico(), ControladorIA())
        jugador.preparar(barajar=False)
        self.assertEqual(len(jugador.reserva_oro), 1)   # oro inicial del castillo
        self.assertEqual(len(jugador.mano), 8)          # mano inicial
        self.assertEqual(len(jugador.castillo), 50 - 1 - 8)

    def test_mulligan_decreciente(self):
        jugador = Jugador("X", crear_mazo_basico(), ControladorIA())
        jugador.preparar(barajar=False)
        jugador.mulligan(repeticion=1)
        self.assertEqual(len(jugador.mano), 7)
        jugador.mulligan(repeticion=2)
        self.assertEqual(len(jugador.mano), 6)

    def test_robo_en_fase_final_y_limite_de_mano(self):
        motor, j1, _ = motor_simple(castillo_cartas=20)
        j1.mano = [crear_oro() for _ in range(9)]
        motor.fase_final(j1)  # roba 1 (queda con 10) y descarta hasta 8
        self.assertEqual(len(j1.mano), 8)
        self.assertEqual(len(j1.castillo), 19)
        self.assertEqual(len(j1.cementerio), 2)


class TestOroYZonas(unittest.TestCase):
    def test_pagar_mueve_oro_a_pagado_y_agrupacion_lo_devuelve(self):
        motor, j1, _ = motor_simple()
        j1.reserva_oro = [crear_oro(), crear_oro(), crear_oro()]
        cuero = crear_cuero()  # coste 3
        j1.mano.append(cuero)
        self.assertTrue(motor.jugar_carta(j1, cuero))
        self.assertEqual(len(j1.reserva_oro), 0)
        self.assertEqual(len(j1.oro_pagado), 3)
        self.assertIn(cuero, j1.linea_defensa)
        motor.fase_agrupacion(j1)
        self.assertEqual(len(j1.reserva_oro), 3)
        self.assertEqual(len(j1.oro_pagado), 0)

    def test_vigilia_pone_un_oro_en_reserva(self):
        motor, j1, _ = motor_simple()
        j1.mano = [crear_oro(), crear_oro()]
        motor.fase_vigilia(j1)  # la IA siempre baja un oro
        self.assertEqual(len(j1.reserva_oro), 1)
        self.assertEqual(len(j1.mano), 1)


class TestCombatePorLineas(unittest.TestCase):
    def test_diferencia_de_fuerzas_dana_castillo(self):
        motor, j1, j2 = motor_simple(castillo_cartas=10)
        grande, chico = crear_caicai_vilu(), crear_cuero()  # F7 vs F3, sin habilidades
        j1.linea_ataque.append(grande)
        j2.linea_defensa.append(chico)
        motor._combate(j1, grande, j2, chico)
        self.assertNotIn(chico, j2.aliados)          # bloqueador destruido
        self.assertIn(grande, j1.linea_ataque)       # atacante sobrevive
        self.assertEqual(len(j2.castillo), 10 - 4)   # diferencia 7-3=4 botada

    def test_fuerzas_iguales_mueren_ambos_sin_dano(self):
        motor, j1, j2 = motor_simple(castillo_cartas=10)
        a, b = crear_cuero(), crear_cuero()
        j1.linea_ataque.append(a)
        j2.linea_defensa.append(b)
        motor._combate(j1, a, j2, b)
        self.assertNotIn(a, j1.aliados)
        self.assertNotIn(b, j2.aliados)
        self.assertEqual(len(j2.castillo), 10)

    def test_bloqueador_mas_fuerte_destruye_atacante(self):
        motor, j1, j2 = motor_simple(castillo_cartas=10)
        chico, grande = crear_colocolo(), crear_caicai_vilu()
        j1.linea_ataque.append(chico)
        j2.linea_defensa.append(grande)
        motor._combate(j1, chico, j2, grande)
        self.assertNotIn(chico, j1.aliados)
        self.assertIn(grande, j2.linea_defensa)
        self.assertEqual(len(j2.castillo), 10)

    def test_atacar_mueve_a_linea_de_ataque(self):
        motor, j1, j2 = motor_simple(castillo_cartas=10)
        atacante = crear_cuero()
        atacante.mareo = False
        j1.linea_defensa.append(atacante)
        motor.fase_batalla(j1)
        self.assertIn(atacante, j1.linea_ataque)
        self.assertEqual(len(j2.castillo), 10 - 3)  # sin bloqueo, fuerza completa

    def test_mareo_no_ataca_pero_defensa_bloquea(self):
        motor, j1, _ = motor_simple()
        nuevo = crear_cuero()  # mareo=True por defecto
        j1.linea_defensa.append(nuevo)
        disponibles = [a for a in j1.linea_defensa if not a.mareo]
        self.assertEqual(disponibles, [])           # no puede atacar
        self.assertIn(nuevo, j1.linea_defensa)      # pero sí está para bloquear


class TestHabilidades(unittest.TestCase):
    def test_alicanto_roba_al_entrar(self):
        motor, j1, _ = motor_simple(castillo_cartas=5)
        alicanto = crear_alicanto()
        j1.mano.append(alicanto)
        j1.reserva_oro = [crear_oro(), crear_oro()]
        motor.jugar_carta(j1, alicanto)
        self.assertEqual(len(j1.mano), 1)  # robó una carta

    def test_pincoya_recupera_cartas_del_cementerio(self):
        motor, j1, _ = motor_simple(castillo_cartas=5)
        j1.cementerio = [crear_oro(), crear_oro(), crear_oro()]
        pincoya = crear_pincoya()
        j1.mano.append(pincoya)
        j1.reserva_oro = [crear_oro(), crear_oro()]
        motor.jugar_carta(j1, pincoya)
        self.assertEqual(len(j1.castillo), 7)      # +2 recuperadas
        self.assertEqual(len(j1.cementerio), 1)

    def test_machitun_no_recupera_mas_que_el_cementerio(self):
        motor, j1, _ = motor_simple(castillo_cartas=5)
        j1.cementerio = [crear_oro()]
        talisman = crear_machitun()
        j1.mano.append(talisman)
        j1.reserva_oro = [crear_oro(), crear_oro()]
        motor.jugar_carta(j1, talisman)
        self.assertEqual(len(j1.castillo), 6)      # solo había 1 para recuperar
        self.assertIn(talisman, j1.cementerio)

    def test_fiura_puede_matar_debilitando(self):
        motor, j1, j2 = motor_simple(castillo_cartas=5)
        victima = crear_colocolo()  # fuerza 1
        j2.linea_defensa.append(victima)
        fiura = crear_fiura()
        j1.mano.append(fiura)
        j1.reserva_oro = [crear_oro(), crear_oro()]
        motor.jugar_carta(j1, fiura)
        self.assertNotIn(victima, j2.aliados)  # quedó con fuerza 0 y murió
        self.assertEqual(len(j2.mano), 1)      # su "al morir: roba 1" se disparó


class TestArmasYTotems(unittest.TestCase):
    def test_arma_se_anexa_y_suma_fuerza(self):
        motor, j1, _ = motor_simple()
        portador = crear_cuero()
        j1.linea_defensa.append(portador)
        arma = crear_cuchillo_machi()
        j1.mano.append(arma)
        j1.reserva_oro = [crear_oro()]
        self.assertTrue(motor.jugar_carta(j1, arma))
        self.assertIn(arma, portador.armas)
        self.assertEqual(motor.fuerza_efectiva(j1, portador), 4)  # 3 + 1

    def test_arma_sin_portador_no_se_puede_jugar(self):
        motor, j1, _ = motor_simple()
        arma = crear_cuchillo_machi()
        j1.mano.append(arma)
        j1.reserva_oro = [crear_oro()]
        self.assertFalse(motor.jugar_carta(j1, arma))
        self.assertIn(arma, j1.mano)

    def test_armas_mueren_con_su_portador(self):
        motor, j1, _ = motor_simple()
        portador = crear_cuero()
        arma = crear_cuchillo_machi()
        portador.armas.append(arma)
        j1.linea_defensa.append(portador)
        motor.destruir_aliado(j1, portador)
        self.assertIn(arma, j1.cementerio)
        self.assertIn(portador, j1.cementerio)

    def test_totem_da_fuerza_solo_a_su_raza(self):
        motor, j1, _ = motor_simple()
        bestia = crear_colocolo()      # raza Bestia, F1
        espiritu = crear_pincoya()     # raza Espíritu, F1
        j1.linea_defensa.extend([bestia, espiritu])
        totem = crear_totem_bestia()
        j1.mano.append(totem)
        j1.reserva_oro = [crear_oro() for _ in range(3)]
        motor.jugar_carta(j1, totem)
        self.assertIn(totem, j1.linea_apoyo)
        self.assertEqual(motor.fuerza_efectiva(j1, bestia), 2)
        self.assertEqual(motor.fuerza_efectiva(j1, espiritu), 1)
        j1.linea_apoyo.remove(totem)   # el efecto continuo cesa al salir
        self.assertEqual(motor.fuerza_efectiva(j1, bestia), 1)


class TestArbolHabilidades(unittest.TestCase):
    def test_respeta_requisitos_y_costes(self):
        perfil = Perfil(puntos=10)
        self.assertFalse(perfil.desbloquear("piel_cuero")[0])  # requiere grito_guerra
        self.assertTrue(perfil.desbloquear("grito_guerra")[0])
        self.assertTrue(perfil.desbloquear("piel_cuero")[0])
        self.assertEqual(perfil.puntos, 7)

    def test_proteccion_absorbe_dano_por_turno(self):
        motor, j1, _ = motor_simple(castillo_cartas=10)
        j1.bonos["proteccion_por_turno"] = 1
        j1.proteccion_restante = 1
        motor.dana_castillo(j1, 3)
        self.assertEqual(len(j1.castillo), 8)   # 3 - 1 absorbido = 2 botadas
        motor.dana_castillo(j1, 1)              # la protección ya se gastó
        self.assertEqual(len(j1.castillo), 7)
        motor.fase_agrupacion(j1)               # se restaura al agruparse
        self.assertEqual(j1.proteccion_restante, 1)

    def test_recuperacion_final_de_turno(self):
        motor, j1, _ = motor_simple(castillo_cartas=10)
        j1.bonos["recuperacion_final_turno"] = 1
        j1.cementerio = [crear_oro()]
        motor.fase_final(j1)
        self.assertEqual(len(j1.cementerio), 0)
        self.assertEqual(len(j1.castillo), 10)  # +1 recuperada, -1 robada

    def test_oro_inicial_extra(self):
        jugador = Jugador("X", crear_mazo_basico(), ControladorIA(),
                          bonos={"oro_inicial": 1})
        jugador.preparar(barajar=False)
        self.assertEqual(len(jugador.reserva_oro), 2)


class TestPartidaCompleta(unittest.TestCase):
    def test_ia_vs_ia_termina_con_ganador(self):
        for semilla in (1, 7, 21, 42, 99):
            motor = partida_ia_vs_ia(semilla)
            self.assertIsNotNone(motor.ganador, f"sin ganador con semilla {semilla}")
            perdedor = motor.rival(motor.ganador)
            self.assertEqual(len(perdedor.castillo), 0)


if __name__ == "__main__":
    unittest.main()
