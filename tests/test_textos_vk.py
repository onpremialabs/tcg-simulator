"""Pruebas del extractor de patrones de los textos oficiales del set VK y
de los efectos nuevos (destruir/desterrar objetivo, remover Castillo rival)."""

import unittest

from criatures_tcg.cartas import Aliado, Carta, TIPO_ALIADO, crear_oro
from criatures_tcg.controladores import ControladorIA
from criatures_tcg import habilidades as h
from criatures_tcg.jugador import Jugador
from criatures_tcg.motor import Motor
from criatures_tcg.vocabulario import extraer_de_texto, parsear_tolerante


def motor_simple(castillo=12):
    j1 = Jugador("A", [crear_oro() for _ in range(castillo)], ControladorIA())
    j2 = Jugador("B", [crear_oro() for _ in range(castillo)], ControladorIA())
    return Motor(j1, j2, silencioso=True), j1, j2


class TestEfectosNuevos(unittest.TestCase):
    def test_destruye_objetivo(self):
        motor, j1, j2 = motor_simple()
        victima = Aliado("Grande", TIPO_ALIADO, fuerza=9)
        j2.linea_defensa.append(victima)
        h.destruye_objetivo()(motor, j1, None, victima)
        self.assertNotIn(victima, j2.aliados)
        self.assertIn(victima, j2.cementerio)

    def test_destierra_objetivo(self):
        motor, j1, j2 = motor_simple()
        victima = Aliado("Grande", TIPO_ALIADO, fuerza=9)
        j2.linea_defensa.append(victima)
        h.destierra_objetivo()(motor, j1, None, victima)
        self.assertIn(victima, j2.destierro)
        self.assertNotIn(victima, j2.cementerio)

    def test_remueve_castillo_rival(self):
        motor, j1, j2 = motor_simple(castillo=12)
        h.remueve_castillo_rival(5)(motor, j1, None, None)
        self.assertEqual(len(j2.castillo), 7)
        self.assertEqual(len(j2.remocion), 5)

    def test_etiquetas(self):
        self.assertEqual(h.destruye_objetivo().etiqueta, "destruir_objetivo")
        self.assertEqual(h.destierra_objetivo().etiqueta, "desterrar_objetivo")
        self.assertEqual(h.remueve_castillo_rival(3).etiqueta, "remover_castillo")


class TestExtractor(unittest.TestCase):
    def test_al_entrar_bota_al_rival(self):
        habs, _, cubierto = extraer_de_texto(
            "Cuando entra en juego, el jugador objetivo bota 3 cartas.")
        self.assertEqual(len(habs), 1)
        self.assertEqual(habs[0].disparador, h.AL_ENTRAR)
        self.assertEqual(habs[0].efecto.etiqueta, "botar_rival")
        self.assertEqual(habs[0].efecto.magnitud, 3)
        self.assertTrue(cubierto)

    def test_al_jugar_roba(self):
        habs, _, _ = extraer_de_texto("Cuando juegues esta carta, robas 2 cartas.")
        self.assertEqual(habs[0].disparador, h.AL_JUGAR)
        self.assertEqual(habs[0].efecto.etiqueta, "robar")
        self.assertEqual(habs[0].efecto.magnitud, 2)

    def test_destruye_el_aliado_objetivo(self):
        habs, _, _ = extraer_de_texto("Cuando entra en juego, destruye el Aliado objetivo.")
        self.assertEqual(habs[0].efecto.etiqueta, "destruir_objetivo")
        self.assertEqual(habs[0].objetivo, h.OBJ_ALIADO_RIVAL)

    def test_remueve_castillo(self):
        habs, _, _ = extraer_de_texto(
            "Cuando entra en juego, el oponente objetivo remueve las 5 primeras "
            "cartas de su Castillo.")
        self.assertEqual(habs[0].efecto.etiqueta, "remover_castillo")
        self.assertEqual(habs[0].efecto.magnitud, 5)

    def test_descarta_una(self):
        habs, _, _ = extraer_de_texto(
            "Cuando entra en juego, el jugador objetivo descarta al azar una carta de su Mano.")
        self.assertEqual(habs[0].efecto.etiqueta, "descartar_rival")
        self.assertEqual(habs[0].efecto.magnitud, 1)

    def test_bota_propio_no_se_confunde_con_rival(self):
        # "puedes botar 4 cartas" (coste propio) NO debe mapear a botar_rival.
        habs, _, cubierto = extraer_de_texto(
            "Cuando juegues esta carta, puedes botar 4 cartas.")
        self.assertEqual([hh.efecto.etiqueta for hh in habs], [])
        self.assertFalse(cubierto)  # disparador sin efecto reconocido

    def test_frase_no_disparadora_no_cubre(self):
        habs, _, cubierto = extraer_de_texto("Cuando uses la barrera de esta carta, roba 1 carta.")
        self.assertEqual(habs, [])
        self.assertFalse(cubierto)

    def test_texto_vacio(self):
        habs, desc, cubierto = extraer_de_texto("")
        self.assertEqual(habs, [])
        self.assertTrue(cubierto)  # nada que cubrir


class TestIntegracionParseo(unittest.TestCase):
    def test_palabras_clave_mas_efecto_extraido(self):
        r = parsear_tolerante(
            "Furia, exhumar. Cuando entra en juego, el jugador objetivo bota 3 cartas.")
        self.assertEqual(r["palabras_clave"], {"furia", "exhumar"})
        self.assertEqual(len(r["habilidades"]), 1)
        self.assertEqual(r["habilidades"][0].efecto.etiqueta, "botar_rival")

    def test_texto_puro_disparador_es_completo(self):
        r = parsear_tolerante("Cuando entra en juego, robas 2 cartas.")
        self.assertEqual(r["soporte"], "completo")
        self.assertEqual(len(r["habilidades"]), 1)

    def test_texto_con_cola_es_parcial(self):
        r = parsear_tolerante(
            "Cuando entra en juego, robas 2 cartas. Reduce su coste en 1 por cada Eterno.")
        self.assertEqual(r["soporte"], "parcial")
        self.assertEqual(len(r["habilidades"]), 1)


class TestEfectoEnPartida(unittest.TestCase):
    def test_al_entrar_bota_dispara_al_jugar_carta(self):
        motor, j1, j2 = motor_simple(castillo=12)
        bombardero = Aliado(
            "Bombardero", TIPO_ALIADO, coste=0, fuerza=2,
            habilidades=parsear_tolerante(
                "Cuando entra en juego, el jugador objetivo bota 3 cartas.")["habilidades"])
        j1.mano.append(bombardero)
        motor.jugar_carta(j1, bombardero)
        self.assertEqual(len(j2.castillo), 9)  # botó 3 al entrar


if __name__ == "__main__":
    unittest.main()
