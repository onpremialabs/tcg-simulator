"""Pruebas de la Cancelación: apagar los efectos de cartas que entran en
juego o que ya están en juego, y las habilidades activadas desde la mano,
el Cementerio y el Destierro."""

import unittest

from criatures_tcg.cartas import (Aliado, Carta, Totem, TIPO_ALIADO,
                                  TIPO_TALISMAN, TIPO_TOTEM, crear_oro)
from criatures_tcg.controladores import ControladorIA
from criatures_tcg import habilidades as h
from criatures_tcg.jugador import Jugador
from criatures_tcg.motor import Motor
from criatures_tcg.vocabulario import parsear


def motor_simple(castillo_cartas: int = 10):
    j1 = Jugador("A", [crear_oro() for _ in range(castillo_cartas)], ControladorIA())
    j2 = Jugador("B", [crear_oro() for _ in range(castillo_cartas)], ControladorIA())
    return Motor(j1, j2, silencioso=True), j1, j2


def carta_cancelar(coste: int = 1) -> Carta:
    return Carta("Silencio", TIPO_TALISMAN, coste=coste,
                 habilidades=[h.Habilidad("Silencio", "", h.AL_JUGAR,
                                          h.cancela_efectos(),
                                          objetivo=h.OBJ_PERMANENTE_RIVAL)])


class TestCancelarEnJuego(unittest.TestCase):
    def test_talisman_cancela_totem_rival(self):
        motor, j1, j2 = motor_simple()
        totem = Totem("Ídolo", TIPO_TOTEM, bono_continuo={"fuerza_aliados": 2})
        aliado = Aliado("Bestia", TIPO_ALIADO, fuerza=3)
        j2.linea_apoyo.append(totem)
        j2.linea_defensa.append(aliado)
        self.assertEqual(motor.fuerza_efectiva(j2, aliado), 5)
        j1.mano.append(carta_cancelar())
        j1.reserva_oro.append(crear_oro())
        motor.jugar_carta(j1, j1.mano[-1])
        # La IA apunta al Tótem (único permanente con efectos) y lo apaga.
        self.assertTrue(totem.cancelada)
        self.assertIn(totem, j2.linea_apoyo)  # sigue en juego, pero sin bono
        self.assertEqual(motor.fuerza_efectiva(j2, aliado), 3)

    def test_aliado_cancelado_no_dispara_ni_al_morir(self):
        motor, j1, j2 = motor_simple()
        aliado = Aliado("Vengativo", TIPO_ALIADO, fuerza=2, habilidades=[
            h.Habilidad("Venganza", "", h.AL_MORIR, h.dana_castillo_rival(3))])
        j2.linea_defensa.append(aliado)
        motor.cancelar_efectos(aliado)
        motor.destruir_aliado(j2, aliado)
        self.assertEqual(len(j1.castillo), 10)  # la venganza no se disparó
        # Al salir del juego la Cancelación se limpia (solo dura en juego).
        self.assertFalse(aliado.cancelada)
        self.assertIn(aliado, j2.cementerio)

    def test_cancelar_apaga_palabras_clave(self):
        motor, _, j2 = motor_simple()
        aliado = Aliado("Fantasma", TIPO_ALIADO, fuerza=2, imbloqueable=True,
                        palabras_clave={"furia", "inmunidad"})
        j2.linea_defensa.append(aliado)
        motor.cancelar_efectos(aliado)
        self.assertFalse(aliado.imbloqueable)
        self.assertFalse(aliado.tiene("furia"))
        self.assertFalse(aliado.tiene("inmunidad"))


class TestCancelarAlEntrar(unittest.TestCase):
    def test_rival_cancela_al_permanente_que_entra(self):
        motor, j1, j2 = motor_simple()
        grande = Aliado("Grande", TIPO_ALIADO, coste=0, fuerza=5, habilidades=[
            h.Habilidad("Saqueo", "", h.AL_ENTRAR, h.dana_castillo_rival(3))])
        j1.mano.append(grande)
        j2.mano.append(carta_cancelar())
        j2.reserva_oro.append(crear_oro())
        motor.jugar_carta(j1, grande)
        # La carta ENTRA igual (a diferencia de la Anulación), pero apagada.
        self.assertIn(grande, j1.linea_defensa)
        self.assertTrue(grande.cancelada)
        self.assertEqual(len(j2.castillo), 10)   # el saqueo no se disparó
        self.assertEqual(len(j2.reserva_oro), 0)  # pagó la Cancelación
        self.assertEqual(len(j2.mano), 0)
        self.assertEqual(len(j2.cementerio), 1)

    def test_ia_no_gasta_la_cancelacion_en_cartas_menores(self):
        motor, j1, j2 = motor_simple()
        chico = Aliado("Chico", TIPO_ALIADO, coste=0, fuerza=1, habilidades=[
            h.Habilidad("Chispita", "", h.AL_ENTRAR, h.roba_cartas(1))])
        j1.mano.append(chico)
        j2.mano.append(carta_cancelar())
        j2.reserva_oro.append(crear_oro())
        motor.jugar_carta(j1, chico)
        self.assertFalse(chico.cancelada)
        self.assertEqual(len(j2.mano), 1)  # guardó su Cancelación

    def test_vanila_no_abre_ventana(self):
        motor, j1, j2 = motor_simple()
        vanila = Aliado("Simple", TIPO_ALIADO, coste=0, fuerza=5)
        j1.mano.append(vanila)
        j2.mano.append(carta_cancelar())
        j2.reserva_oro.append(crear_oro())
        motor.jugar_carta(j1, vanila)
        self.assertFalse(vanila.cancelada)  # nada que cancelar
        self.assertEqual(len(j2.mano), 1)


class TestActivadasDesdeZonas(unittest.TestCase):
    def _con_activada(self, nombre: str) -> Carta:
        return Carta(nombre, TIPO_TALISMAN, habilidades=[
            h.Habilidad("Eco", "", h.ACTIVADA, h.dana_castillo_rival(1),
                        costes=(1,))])

    def test_activada_desde_cementerio_mano_y_destierro(self):
        motor, j1, _ = motor_simple()
        j1.cementerio.append(self._con_activada("Del Cementerio"))
        j1.mano.append(self._con_activada("De la Mano"))
        j1.destierro.append(self._con_activada("Del Destierro"))
        j1.reserva_oro.append(crear_oro())
        fuentes = [f.nombre for f, _ in motor._activadas_jugables(j1)]
        self.assertEqual(sorted(fuentes),
                         ["De la Mano", "Del Cementerio", "Del Destierro"])

    def test_activada_desde_cementerio_se_dispara(self):
        motor, j1, j2 = motor_simple()
        eco = self._con_activada("Eco")
        j1.cementerio.append(eco)
        j1.reserva_oro.append(crear_oro())
        exito = motor.activar_habilidad(j1, eco, eco.habilidades[0])
        self.assertTrue(exito)
        self.assertEqual(len(j2.castillo), 9)     # botó 1
        self.assertIn(eco, j1.cementerio)         # la carta no se mueve
        self.assertEqual(len(j1.reserva_oro), 0)  # pagó el coste

    def test_carta_cancelada_no_ofrece_activadas(self):
        motor, j1, _ = motor_simple()
        aliado = Aliado("Chamán", TIPO_ALIADO, fuerza=2, habilidades=[
            h.Habilidad("Rito", "", h.ACTIVADA, h.dana_castillo_rival(1),
                        costes=(1,))])
        j1.linea_defensa.append(aliado)
        j1.reserva_oro.append(crear_oro())
        self.assertEqual(len(motor._activadas_jugables(j1)), 1)
        motor.cancelar_efectos(aliado)
        self.assertEqual(motor._activadas_jugables(j1), [])


class TestVocabularioCancelar(unittest.TestCase):
    def test_parsea_cancelar(self):
        r = parsear("al_jugar:cancelar(1)")
        self.assertEqual(len(r["habilidades"]), 1)
        habilidad = r["habilidades"][0]
        self.assertEqual(habilidad.objetivo, h.OBJ_PERMANENTE_RIVAL)
        self.assertEqual(habilidad.efecto.etiqueta, "cancelar")
        self.assertTrue(h.es_cancelacion(
            Carta("X", TIPO_TALISMAN, habilidades=r["habilidades"])))


class TestJuicioIA(unittest.TestCase):
    def test_no_juega_cancelar_sin_permanentes_con_efectos(self):
        motor, j1, j2 = motor_simple()
        ia = j1.controlador
        carta = carta_cancelar()
        # Rival solo con un aliado vanila: nada que cancelar.
        j2.linea_defensa.append(Aliado("Simple", TIPO_ALIADO, fuerza=3))
        self.assertFalse(ia._vale_la_pena(motor, j1, carta))
        # Con un tótem activo, sí.
        j2.linea_apoyo.append(Totem("Ídolo", TIPO_TOTEM,
                                    bono_continuo={"fuerza_aliados": 1}))
        self.assertTrue(ia._vale_la_pena(motor, j1, carta))


if __name__ == "__main__":
    unittest.main()
