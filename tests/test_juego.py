"""Pruebas del motor, las habilidades y el árbol de habilidades."""

import random
import unittest

from criatures_tcg.arbol_habilidades import Perfil
from criatures_tcg.controladores import ControladorIA
from criatures_tcg.datos_cartas import (
    crear_alicanto,
    crear_caicai_vilu,
    crear_colocolo,
    crear_cuero,
    crear_fiura,
    crear_machitun,
    crear_mazo_basico,
    crear_pincoya,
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


def motor_vacio() -> tuple[Motor, Jugador, Jugador]:
    j1 = Jugador("A", [], ControladorIA())
    j2 = Jugador("B", [], ControladorIA())
    return Motor(j1, j2, silencioso=True), j1, j2


class TestCombate(unittest.TestCase):
    def test_atacante_mas_fuerte_mata_al_bloqueador(self):
        motor, j1, j2 = motor_vacio()
        grande, chico = crear_caicai_vilu(), crear_colocolo()
        j1.aliados.append(grande)
        j2.aliados.append(chico)
        motor._combate(j1, grande, j2, chico)
        self.assertIn(grande, j1.aliados)
        self.assertNotIn(chico, j2.aliados)
        self.assertIn(chico, j2.cementerio)

    def test_fuerzas_iguales_mueren_ambos(self):
        motor, j1, j2 = motor_vacio()
        a, b = crear_cuero(), crear_cuero()
        j1.aliados.append(a)
        j2.aliados.append(b)
        motor._combate(j1, a, j2, b)
        self.assertNotIn(a, j1.aliados)
        self.assertNotIn(b, j2.aliados)

    def test_ataque_sin_bloqueo_dana_castillo(self):
        motor, j1, j2 = motor_vacio()
        atacante = crear_cuero()
        atacante.mareo = False
        j1.aliados.append(atacante)
        castillo_antes = j2.castillo
        motor.fase_ataque(j1)
        self.assertEqual(j2.castillo, castillo_antes - 3)


class TestHabilidades(unittest.TestCase):
    def test_alicanto_roba_al_entrar(self):
        motor, j1, _ = motor_vacio()
        j1.mazo = [crear_colocolo()]
        alicanto = crear_alicanto()
        j1.mano.append(alicanto)
        j1.oro_disponible = alicanto.coste
        motor.jugar_carta(j1, alicanto)
        self.assertEqual(len(j1.mano), 1)  # robó una carta

    def test_pincoya_cura_al_entrar(self):
        motor, j1, _ = motor_vacio()
        j1.castillo -= 5
        pincoya = crear_pincoya()
        j1.mano.append(pincoya)
        j1.oro_disponible = pincoya.coste
        motor.jugar_carta(j1, pincoya)
        self.assertEqual(j1.castillo, j1.castillo_maximo - 3)

    def test_machitun_no_cura_sobre_el_maximo(self):
        motor, j1, _ = motor_vacio()
        j1.castillo -= 1
        talisman = crear_machitun()
        j1.mano.append(talisman)
        j1.oro_disponible = talisman.coste
        motor.jugar_carta(j1, talisman)
        self.assertEqual(j1.castillo, j1.castillo_maximo)
        self.assertIn(talisman, j1.cementerio)

    def test_fiura_puede_matar_debilitando(self):
        motor, j1, j2 = motor_vacio()
        victima = crear_colocolo()  # fuerza 1
        j2.aliados.append(victima)
        j2.mazo = [crear_cuero()]  # para el "al morir: roba 1" del Colo Colo
        fiura = crear_fiura()
        j1.mano.append(fiura)
        j1.oro_disponible = fiura.coste
        motor.jugar_carta(j1, fiura)
        self.assertNotIn(victima, j2.aliados)  # quedó con fuerza 0 y murió
        self.assertEqual(len(j2.mano), 1)  # se disparó su habilidad al morir


class TestArbolHabilidades(unittest.TestCase):
    def test_no_desbloquea_sin_puntos(self):
        perfil = Perfil()
        exito, _ = perfil.desbloquear("grito_guerra")
        self.assertFalse(exito)

    def test_respeta_requisitos(self):
        perfil = Perfil(puntos=10)
        exito, _ = perfil.desbloquear("piel_cuero")
        self.assertFalse(exito)  # requiere grito_guerra
        self.assertTrue(perfil.desbloquear("grito_guerra")[0])
        self.assertTrue(perfil.desbloquear("piel_cuero")[0])
        self.assertEqual(perfil.puntos, 7)

    def test_bonos_se_acumulan(self):
        perfil = Perfil(puntos=10, nodos_desbloqueados=["grito_guerra", "piel_cuero", "furia_camahueto"])
        bonos = perfil.bonos_totales()
        self.assertEqual(bonos["fuerza_aliados"], 2)
        self.assertEqual(bonos["castillo_extra"], 3)

    def test_bonos_se_aplican_al_jugador(self):
        jugador = Jugador("X", [], ControladorIA(), bonos={"castillo_extra": 3, "oro_inicial": 1})
        self.assertEqual(jugador.castillo, 23)
        self.assertEqual(jugador.oros_en_juego, 1)

    def test_persistencia(self):
        import tempfile
        from pathlib import Path

        perfil = Perfil(puntos=5, victorias=2, nodos_desbloqueados=["yerbas"])
        with tempfile.TemporaryDirectory() as carpeta:
            ruta = Path(carpeta) / "perfil.json"
            perfil.guardar(ruta)
            cargado = Perfil.cargar(ruta)
        self.assertEqual(cargado.puntos, 5)
        self.assertEqual(cargado.victorias, 2)
        self.assertEqual(cargado.nodos_desbloqueados, ["yerbas"])


class TestPartidaCompleta(unittest.TestCase):
    def test_ia_vs_ia_termina_con_ganador(self):
        for semilla in (1, 7, 42):
            motor = partida_ia_vs_ia(semilla)
            self.assertIsNotNone(motor.ganador, f"sin ganador con semilla {semilla}")
            perdedor = motor.rival(motor.ganador)
            self.assertFalse(perdedor.esta_vivo())


if __name__ == "__main__":
    unittest.main()
