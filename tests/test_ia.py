"""Pruebas del juicio de la IA: etiquetas de efectos, habilidades activadas,
presupuesto de Oro y anulación de amenazas."""

import unittest

from criatures_tcg.cartas import (Aliado, Carta, TIPO_ALIADO, TIPO_TALISMAN,
                                  crear_oro)
from criatures_tcg.controladores import ControladorIA
from criatures_tcg import habilidades as h
from criatures_tcg.jugador import Jugador
from criatures_tcg.motor import Motor


def motor_simple(castillo_cartas: int = 10):
    j1 = Jugador("A", [crear_oro() for _ in range(castillo_cartas)], ControladorIA())
    j2 = Jugador("B", [crear_oro() for _ in range(castillo_cartas)], ControladorIA())
    return Motor(j1, j2, silencioso=True), j1, j2


def talisman(nombre: str, efecto, objetivo=None, coste: int = 0) -> Carta:
    return Carta(nombre, TIPO_TALISMAN, coste=coste,
                 habilidades=[h.Habilidad(nombre, "", h.AL_JUGAR, efecto,
                                          objetivo=objetivo)])


class TestEtiquetasDeEfectos(unittest.TestCase):
    def test_fabricas_exponen_etiqueta_y_magnitud(self):
        casos = [
            (h.roba_cartas(2), "robar", 2),
            (h.recupera_castillo(4), "recuperar", 4),
            (h.dana_castillo_rival(3), "botar_rival", 3),
            (h.rival_descarta(1), "descartar_rival", 1),
            (h.modifica_fuerza(-2), "modificar_fuerza", -2),
            (h.gana_fuerza_propia(1), "ganar_fuerza", 1),
            (h.destruye_aliado_debil(3), "destruir_debil", 3),
            (h.remueve_aliado_debil(3), "remover_debil", 3),
            (h.destierra_aliado_debil(2), "desterrar_debil", 2),
            (h.impide_bloqueos(), "impedir_bloqueos", 0),
        ]
        for efecto, etiqueta, magnitud in casos:
            self.assertEqual(efecto.etiqueta, etiqueta)
            self.assertEqual(efecto.magnitud, magnitud)


class TestValeLaPena(unittest.TestCase):
    def setUp(self):
        self.motor, self.j1, self.j2 = motor_simple()
        self.ia = self.j1.controlador

    def test_no_recupera_con_cementerio_vacio(self):
        carta = talisman("Sanación", h.recupera_castillo(4))
        self.assertFalse(self.ia._vale_la_pena(self.motor, self.j1, carta))
        self.j1.cementerio.append(crear_oro())
        self.assertTrue(self.ia._vale_la_pena(self.motor, self.j1, carta))

    def test_no_destruye_debil_si_todos_son_fuertes(self):
        carta = talisman("Brujería", h.destruye_aliado_debil(2),
                         objetivo=h.OBJ_ALIADO_RIVAL)
        self.j2.linea_defensa.append(Aliado("Grande", TIPO_ALIADO, fuerza=5))
        self.assertFalse(self.ia._vale_la_pena(self.motor, self.j1, carta))
        self.j2.linea_defensa.append(Aliado("Chico", TIPO_ALIADO, fuerza=2))
        self.assertTrue(self.ia._vale_la_pena(self.motor, self.j1, carta))

    def test_objetivo_inmune_no_cuenta(self):
        carta = talisman("Brujería", h.destruye_aliado_debil(2),
                         objetivo=h.OBJ_ALIADO_RIVAL)
        self.j2.linea_defensa.append(
            Aliado("Protegido", TIPO_ALIADO, fuerza=1, palabras_clave={"inmunidad"}))
        self.assertFalse(self.ia._vale_la_pena(self.motor, self.j1, carta))

    def test_no_roba_con_castillo_al_limite(self):
        carta = talisman("Rogativa", h.roba_cartas(2))
        self.j1.castillo = [crear_oro() for _ in range(3)]
        self.assertFalse(self.ia._vale_la_pena(self.motor, self.j1, carta))
        self.j1.castillo = [crear_oro() for _ in range(10)]
        self.assertTrue(self.ia._vale_la_pena(self.motor, self.j1, carta))

    def test_basta_una_habilidad_util(self):
        carta = Carta("Doble", TIPO_TALISMAN, habilidades=[
            h.Habilidad("Sanar", "", h.AL_JUGAR, h.recupera_castillo(2)),
            h.Habilidad("Botar", "", h.AL_JUGAR, h.dana_castillo_rival(2)),
        ])
        # Cementerio vacío: sanar no sirve, pero botar el castillo rival sí.
        self.assertTrue(self.ia._vale_la_pena(self.motor, self.j1, carta))


class TestActivadas(unittest.TestCase):
    def _aliado_con_activada(self, efecto, coste=1, objetivo=None) -> Aliado:
        return Aliado("Chamán", TIPO_ALIADO, fuerza=2, habilidades=[
            h.Habilidad("Rito", "", h.ACTIVADA, efecto, objetivo=objetivo,
                        costes=(coste,))])

    def test_ia_activa_habilidad_util_en_la_ventana(self):
        motor, j1, j2 = motor_simple()
        j1.linea_defensa.append(self._aliado_con_activada(h.dana_castillo_rival(2)))
        j1.reserva_oro.append(crear_oro())
        motor._ventana_activadas(j1)
        self.assertEqual(len(j2.castillo), 8)   # botó 2 cartas
        self.assertEqual(len(j1.reserva_oro), 0)  # pagó el coste
        self.assertEqual(len(j1.oro_pagado), 1)

    def test_ia_no_activa_efecto_inutil(self):
        motor, j1, _ = motor_simple()
        # Recuperar con el Cementerio vacío no logra nada: no gasta el Oro.
        j1.linea_defensa.append(self._aliado_con_activada(h.recupera_castillo(2)))
        j1.reserva_oro.append(crear_oro())
        motor._ventana_activadas(j1)
        self.assertEqual(len(j1.reserva_oro), 1)

    def test_ia_reserva_oro_para_su_mano_en_vigilia(self):
        motor, j1, _ = motor_simple()
        j1.linea_defensa.append(self._aliado_con_activada(h.dana_castillo_rival(1)))
        j1.reserva_oro.extend(crear_oro() for _ in range(3))
        j1.mano.append(Aliado("Caro", TIPO_ALIADO, coste=3, fuerza=3))
        motor.jugador_activo = j1
        motor.fase_actual = "Vigilia"
        ia = j1.controlador
        activadas = motor._activadas_jugables(j1)
        # En su Vigilia guarda el Oro para jugar la mano...
        self.assertIsNone(ia.elegir_activada(motor, j1, activadas))
        # ...pero en el turno rival el Oro vuelve en la Agrupación: lo usa.
        motor.jugador_activo = motor.rival(j1)
        self.assertIsNotNone(ia.elegir_activada(motor, j1, activadas))


class TestRelampagos(unittest.TestCase):
    def setUp(self):
        self.motor, self.j1, self.j2 = motor_simple()
        self.ia = self.j1.controlador
        rayo = talisman("Rayo", h.dana_castillo_rival(2))
        rayo.palabras_clave.add("relampago")
        self.jugables = [(rayo, "mano")]

    def test_guarda_relampagos_en_su_turno_temprano(self):
        self.motor.jugador_activo = self.j1
        self.motor.fase_actual = "Vigilia"
        self.assertIsNone(self.ia.elegir_relampago(self.motor, self.j1, self.jugables))

    def test_responde_en_su_batalla(self):
        self.motor.jugador_activo = self.j1
        self.motor.fase_actual = "Batalla Mitológica"
        self.assertEqual(self.ia.elegir_relampago(self.motor, self.j1, self.jugables),
                         self.jugables[0])

    def test_responde_en_el_turno_rival(self):
        self.motor.jugador_activo = self.j2
        self.motor.fase_actual = "Vigilia"
        self.assertEqual(self.ia.elegir_relampago(self.motor, self.j1, self.jugables),
                         self.jugables[0])


class TestBloqueosConAbsorcion(unittest.TestCase):
    def setUp(self):
        self.motor, self.j1, self.j2 = motor_simple()
        self.ia = self.j1.controlador

    def _bloquear(self, atacante, bloqueadores):
        self.j2.linea_ataque.append(atacante)
        self.j1.linea_defensa.extend(bloqueadores)
        return self.ia.elegir_bloqueos(self.motor, self.j1, [atacante], bloqueadores)

    def test_sacrifica_al_absorbente_contra_un_golpe_grande(self):
        atacante = Aliado("Gigante", TIPO_ALIADO, fuerza=5)
        muro = Aliado("Muro", TIPO_ALIADO, fuerza=2, palabras_clave={"absorcion"})
        otro = Aliado("Otro", TIPO_ALIADO, fuerza=3)
        bloqueos = self._bloquear(atacante, [muro, otro])
        # Sin absorción no bloquearía (moriría gratis y el daño pasa igual);
        # con ella el golpe de 5 no se filtra al Castillo.
        self.assertIs(bloqueos[id(atacante)], muro)

    def test_no_gasta_al_absorbente_en_golpes_chicos(self):
        atacante = Aliado("Menor", TIPO_ALIADO, fuerza=3)
        muro = Aliado("Muro", TIPO_ALIADO, fuerza=1, palabras_clave={"absorcion"})
        bloqueos = self._bloquear(atacante, [muro])
        self.assertEqual(bloqueos, {})  # 3 al Castillo es asumible

    def test_prefiere_matar_al_atacante_antes_que_absorber(self):
        atacante = Aliado("Gigante", TIPO_ALIADO, fuerza=5)
        muro = Aliado("Muro", TIPO_ALIADO, fuerza=1, palabras_clave={"absorcion"})
        campeon = Aliado("Campeón", TIPO_ALIADO, fuerza=6)
        bloqueos = self._bloquear(atacante, [muro, campeon])
        self.assertIs(bloqueos[id(atacante)], campeon)


class TestAnulacion(unittest.TestCase):
    def setUp(self):
        self.motor, self.j1, self.j2 = motor_simple()
        self.ia = self.j1.controlador
        self.trafuca = talisman("Trafuca", h.sin_efecto, coste=2)

    def test_anula_aliado_grande_aunque_sea_barato(self):
        grande = Aliado("Grande", TIPO_ALIADO, coste=2, fuerza=5)
        eleccion = self.ia.decidir_anulacion(
            self.motor, self.j1, grande, [self.trafuca])
        self.assertIs(eleccion, self.trafuca)

    def test_no_gasta_la_anulacion_en_cartas_menores(self):
        chico = Aliado("Chico", TIPO_ALIADO, coste=1, fuerza=1)
        eleccion = self.ia.decidir_anulacion(
            self.motor, self.j1, chico, [self.trafuca])
        self.assertIsNone(eleccion)


if __name__ == "__main__":
    unittest.main()
