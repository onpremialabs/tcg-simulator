"""Pruebas de las palabras clave del motor: exhumar, relámpago, inmunidad,
única, retorno, furia, absorción, mercenario y barrera."""

import tempfile
import unittest
from pathlib import Path

from criatures_tcg.cartas import (Aliado, Carta, TIPO_ALIADO, TIPO_TALISMAN,
                                  crear_oro)
from criatures_tcg.coleccion import Coleccion
from criatures_tcg.controladores import ControladorIA
from criatures_tcg.habilidades import (AL_JUGAR, OBJ_ALIADO_RIVAL, Habilidad,
                                       dana_castillo_rival, sin_efecto)
from criatures_tcg.jugador import Jugador
from criatures_tcg.mazos import limite_copias, validar
from criatures_tcg.motor import Motor
from criatures_tcg.vocabulario import (ErrorDeVocabulario, parsear,
                                       parsear_tolerante)


def motor_simple(castillo_cartas: int = 10):
    j1 = Jugador("A", [crear_oro() for _ in range(castillo_cartas)], ControladorIA())
    j2 = Jugador("B", [crear_oro() for _ in range(castillo_cartas)], ControladorIA())
    return Motor(j1, j2, silencioso=True), j1, j2


class TestVocabulario(unittest.TestCase):
    def test_parsea_palabras_clave(self):
        r = parsear("unica; exhumar; inmunidad")
        self.assertEqual(r["palabras_clave"], {"unica", "exhumar", "inmunidad"})

    def test_acepta_tildes_y_mayusculas(self):
        r = parsear("Única; Relámpago; Absorción")
        self.assertEqual(r["palabras_clave"], {"unica", "relampago", "absorcion"})

    def test_palabra_desconocida_sigue_fallando(self):
        with self.assertRaises(ErrorDeVocabulario):
            parsear("floramelo")

    def test_combina_con_efectos_existentes(self):
        r = parsear("al_entrar:robar(1); exhumar")
        self.assertEqual(len(r["habilidades"]), 1)
        self.assertIn("exhumar", r["palabras_clave"])


class TestParseoParcialDeTextoOficial(unittest.TestCase):
    """El texto oficial de MyL abre con palabras clave que el motor ejecuta:
    se activan (soporte 'parcial') aunque el resto del texto siga pendiente."""

    def test_extrae_las_palabras_iniciales(self):
        r = parsear_tolerante("Furia, lealtad, exhumar, retorno. Cuando entra "
                              "en juego, el jugador objetivo baraja una carta.")
        self.assertEqual(r["soporte"], "parcial")
        self.assertEqual(r["palabras_clave"], {"furia", "exhumar", "retorno"})

    def test_solo_palabras_clave_es_soporte_completo(self):
        r = parsear_tolerante("Única, exhumar.")
        self.assertEqual(r["soporte"], "completo")
        self.assertEqual(r["palabras_clave"], {"unica", "exhumar"})

    def test_imbloqueable_en_la_lista(self):
        r = parsear_tolerante("Imbloqueable, retorno. Cuando entra en juego, roba.")
        self.assertTrue(r["imbloqueable"])
        self.assertEqual(r["palabras_clave"], {"retorno"})
        self.assertEqual(r["soporte"], "parcial")

    def test_tolera_colas_no_reconocidas(self):
        r = parsear_tolerante("Relámpago, réplica: Botar 3 cartas. No puede "
                              "ser anulado.")
        self.assertEqual(r["soporte"], "parcial")
        self.assertEqual(r["palabras_clave"], {"relampago"})

    def test_oracion_normal_no_es_lista_de_palabras(self):
        # No abre con palabras clave: no se extrae ninguna palabra clave...
        r = parsear_tolerante("Cuando uses la barrera de esta carta, gana fuerza.")
        self.assertEqual(r["palabras_clave"], set())
        self.assertEqual(r["soporte"], "ninguno")

    def test_disparador_de_texto_ahora_se_ejecuta(self):
        # ...pero un disparador soportado (spec 006) sí produce efecto.
        r = parsear_tolerante("Cuando entra en juego, roba una carta.")
        self.assertEqual(r["soporte"], "completo")
        self.assertEqual(len(r["habilidades"]), 1)
        self.assertEqual(r["habilidades"][0].efecto.etiqueta, "robar")


class TestFuria(unittest.TestCase):
    def test_furia_ataca_al_entrar(self):
        motor, j1, _ = motor_simple()
        furioso = Aliado("Furioso", TIPO_ALIADO, coste=0, fuerza=3,
                         palabras_clave={"furia"})
        j1.mano.append(furioso)
        motor.jugar_carta(j1, furioso)
        self.assertIn(furioso, j1.linea_defensa)
        self.assertFalse(furioso.mareo)

    def test_aliado_normal_tiene_mareo(self):
        motor, j1, _ = motor_simple()
        normal = Aliado("Normal", TIPO_ALIADO, coste=0, fuerza=3)
        j1.mano.append(normal)
        motor.jugar_carta(j1, normal)
        self.assertTrue(normal.mareo)


class TestInmunidad(unittest.TestCase):
    def _habilidad_rival(self):
        return Habilidad("X", "", AL_JUGAR, sin_efecto, objetivo=OBJ_ALIADO_RIVAL)

    def test_aliado_inmune_no_es_objetivo(self):
        motor, j1, j2 = motor_simple()
        inmune = Aliado("Inmune", TIPO_ALIADO, fuerza=3, palabras_clave={"inmunidad"})
        j2.linea_defensa.append(inmune)
        objetivo = motor._elegir_objetivo(self._habilidad_rival(), j1, inmune)
        self.assertIsNone(objetivo)

    def test_elige_al_no_inmune(self):
        motor, j1, j2 = motor_simple()
        inmune = Aliado("Inmune", TIPO_ALIADO, fuerza=9, palabras_clave={"inmunidad"})
        normal = Aliado("Normal", TIPO_ALIADO, fuerza=4)
        j2.linea_defensa.extend([inmune, normal])
        objetivo = motor._elegir_objetivo(self._habilidad_rival(), j1, normal)
        self.assertIs(objetivo, normal)


class TestAbsorcion(unittest.TestCase):
    def test_bloqueador_con_absorcion_no_filtra_dano(self):
        motor, j1, j2 = motor_simple(castillo_cartas=10)
        atacante = Aliado("Ata", TIPO_ALIADO, fuerza=5)
        bloq = Aliado("Muro", TIPO_ALIADO, fuerza=2, palabras_clave={"absorcion"})
        j1.linea_ataque.append(atacante)
        j2.linea_defensa.append(bloq)
        motor._combate(j1, atacante, j2, bloq)
        self.assertNotIn(bloq, j2.aliados)      # muere al bloquear
        self.assertEqual(len(j2.castillo), 10)  # pero no se filtra daño

    def test_sin_absorcion_si_filtra_dano(self):
        motor, j1, j2 = motor_simple(castillo_cartas=10)
        atacante = Aliado("Ata", TIPO_ALIADO, fuerza=5)
        bloq = Aliado("Débil", TIPO_ALIADO, fuerza=2)
        j1.linea_ataque.append(atacante)
        j2.linea_defensa.append(bloq)
        motor._combate(j1, atacante, j2, bloq)
        self.assertEqual(len(j2.castillo), 7)   # 5 - 2 = 3 de arrastre


class TestBarrera(unittest.TestCase):
    def test_barrera_detiene_el_dano(self):
        motor, j1, _ = motor_simple(castillo_cartas=0)
        muro = Carta("Muro", TIPO_TALISMAN, palabras_clave={"barrera"})
        # El tope del Castillo es el final de la lista (botar hace pop()).
        # Se botan: crear_oro (tope), luego 'muro' -> barrera detiene.
        j1.castillo = [crear_oro(), crear_oro(), crear_oro(), muro, crear_oro()]
        motor.dana_castillo(j1, 5)
        self.assertEqual(len(j1.cementerio), 2)  # un Oro + el Muro, luego se detiene
        self.assertEqual(len(j1.castillo), 3)
        self.assertIn(muro, j1.cementerio)


class TestLimitesDeMazo(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self.col = Coleccion(carpeta_importadas=Path(self._dir.name))
        self.col.registrar_importada({"nombre": "Solitaria", "tipo": "Aliado",
                                      "coste": 1, "fuerza": 1, "habilidad": "unica"})
        self.col.registrar_importada({"nombre": "Merc", "tipo": "Aliado",
                                      "coste": 1, "fuerza": 1, "habilidad": "mercenario"})

    def tearDown(self):
        self._dir.cleanup()

    def test_limite_copias(self):
        self.assertEqual(limite_copias("Solitaria", self.col), 1)
        self.assertIsNone(limite_copias("Merc", self.col))
        self.assertIsNone(limite_copias("Oro", self.col))

    def test_validar_rechaza_dos_unicas(self):
        ok, motivo = validar({"Solitaria": 2, "Oro": 48}, self.col)
        self.assertFalse(ok)
        self.assertIn("Solitaria", motivo)

    def test_validar_acepta_muchas_mercenarias(self):
        ok, _ = validar({"Merc": 5, "Oro": 45}, self.col)
        self.assertTrue(ok)


class TestExhumarYRetorno(unittest.TestCase):
    def test_exhumar_talisman_desde_cementerio_va_a_remocion(self):
        motor, j1, _ = motor_simple(castillo_cartas=5)
        rito = Carta("Rito", TIPO_TALISMAN, coste=0, palabras_clave={"exhumar"})
        j1.cementerio.append(rito)
        self.assertIn((rito, "cementerio"), motor.zonas_jugables(j1))
        self.assertTrue(motor.jugar_carta(j1, rito, zona_origen="cementerio"))
        self.assertIn(rito, j1.remocion)       # "remuévela"
        self.assertNotIn(rito, j1.cementerio)

    def test_retorno_aliado_desde_destierro_entra_en_juego(self):
        motor, j1, _ = motor_simple(castillo_cartas=5)
        vuelto = Aliado("Vuelto", TIPO_ALIADO, coste=0, fuerza=2,
                        palabras_clave={"retorno"})
        j1.destierro.append(vuelto)
        self.assertIn((vuelto, "destierro"), motor.zonas_jugables(j1))
        self.assertTrue(motor.jugar_carta(j1, vuelto, zona_origen="destierro"))
        self.assertIn(vuelto, j1.linea_defensa)
        self.assertNotIn(vuelto, j1.destierro)

    def test_no_se_juega_sin_la_palabra_clave(self):
        motor, j1, _ = motor_simple(castillo_cartas=5)
        rito = Carta("Rito", TIPO_TALISMAN, coste=0)  # sin exhumar
        j1.cementerio.append(rito)
        self.assertFalse(motor.jugar_carta(j1, rito, zona_origen="cementerio"))


class GuionRelampago(ControladorIA):
    """IA que juega una carta relámpago concreta cuando se le ofrece prioridad."""

    def __init__(self, plan):
        self.plan = list(plan)

    def elegir_relampago(self, motor, jugador, jugables):
        for carta, zona in jugables:
            if carta in self.plan:
                self.plan.remove(carta)
                return (carta, zona)
        return None


class TestRelampago(unittest.TestCase):
    def test_rival_juega_relampago_en_ventana_de_prioridad(self):
        motor, j1, j2 = motor_simple(castillo_cartas=10)
        efecto = Habilidad("Rayo", "", AL_JUGAR, dana_castillo_rival(2))
        rayo = Carta("Rayo", TIPO_TALISMAN, coste=1, habilidades=[efecto],
                     palabras_clave={"relampago"})
        j2.controlador = GuionRelampago([rayo])
        j2.mano.append(rayo)
        j2.reserva_oro.append(crear_oro())  # oro para pagar el coste 1

        motor._ventana_relampago(j1)  # j1 activo; j2 (reactivo) tiene prioridad

        self.assertEqual(len(j1.castillo), 8)  # el rayo botó 2 del Castillo activo
        self.assertIn(rayo, j2.cementerio)

    def test_sin_relampago_no_pasa_nada(self):
        motor, j1, j2 = motor_simple(castillo_cartas=10)
        normal = Carta("Comun", TIPO_TALISMAN, coste=1)
        j2.mano.append(normal)
        j2.reserva_oro.append(crear_oro())
        motor._ventana_relampago(j1)
        self.assertIn(normal, j2.mano)  # no se jugó
        self.assertEqual(len(j1.castillo), 10)


class GuionActivada(ControladorIA):
    """IA que activa la primera habilidad activada que se le ofrezca, una vez."""

    def __init__(self):
        self.veces = 0

    def elegir_activada(self, motor, jugador, activadas):
        if activadas and self.veces == 0:
            self.veces += 1
            return activadas[0]
        return None


def _aliado_activada(coste=1):
    from criatures_tcg.habilidades import ACTIVADA
    hab = Habilidad("Chispa", "Paga oro: bota 1 del rival.", ACTIVADA,
                    dana_castillo_rival(1), costes=(coste,))
    return Aliado("Volcán", TIPO_ALIADO, coste=0, fuerza=1, habilidades=[hab])


class TestActivada(unittest.TestCase):
    def test_ventana_activadas_cobra_oro_y_aplica_efecto(self):
        motor, j1, j2 = motor_simple(castillo_cartas=10)
        volcan = _aliado_activada(coste=1)
        j2.linea_defensa.append(volcan)
        j2.reserva_oro.append(crear_oro())  # oro para pagar el coste 1
        j2.controlador = GuionActivada()

        motor._ventana_activadas(j1)  # j1 activo; j2 (reactivo) tiene prioridad

        self.assertEqual(len(j1.castillo), 9)   # botó 1 del Castillo activo
        self.assertEqual(len(j2.reserva_oro), 0)  # pagó su Oro
        self.assertEqual(len(j2.oro_pagado), 1)

    def test_sin_oro_la_activada_no_esta_disponible(self):
        motor, _, j2 = motor_simple(castillo_cartas=10)
        volcan = _aliado_activada(coste=1)
        j2.linea_defensa.append(volcan)  # sin Oro en la Reserva
        self.assertEqual(motor._activadas_jugables(j2), [])

    def test_activar_habilidad_devuelve_false_sin_oro(self):
        motor, _, j2 = motor_simple(castillo_cartas=10)
        volcan = _aliado_activada(coste=1)
        j2.linea_defensa.append(volcan)
        hab = volcan.habilidades[0]
        self.assertFalse(motor.activar_habilidad(j2, volcan, hab))


class TestFasesEnLog(unittest.TestCase):
    def test_el_log_nombra_las_fases_y_el_robo_inicial(self):
        registro = []
        j1 = Jugador("A", [crear_oro() for _ in range(12)], ControladorIA())
        j2 = Jugador("B", [crear_oro() for _ in range(12)], ControladorIA())
        motor = Motor(j1, j2, al_registrar=registro.append)
        motor.turno_numero = 0
        motor.preparar_jugadores()
        motor.turno(j1)
        texto = "\n".join(registro)
        self.assertIn("mano inicial", texto)
        for fase in ("Agrupación", "Vigilia", "Batalla Mitológica", "Fase Final"):
            self.assertIn(fase, texto)


class TestTurnoInicial(unittest.TestCase):
    def test_el_que_parte_no_roba_en_su_turno_inicial(self):
        # Manos y campos vacíos: el único robo posible sería el de la Agrupación.
        motor, j1, _ = motor_simple(castillo_cartas=20)
        motor.turno(j1)  # turno_numero pasa a 1: es el turno inicial de quien parte
        self.assertEqual(motor.turno_numero, 1)
        self.assertEqual(len(j1.castillo), 20)  # no robó en su turno inicial
        self.assertEqual(len(j1.mano), 0)

    def test_en_turnos_posteriores_si_roba(self):
        motor, j1, j2 = motor_simple(castillo_cartas=20)
        motor.turno(j1)   # turno 1: no roba
        motor.turno(j2)   # turno 2: sí roba en la Fase de Agrupación
        self.assertEqual(len(j1.castillo), 20)  # el que parte no robó en su T1
        self.assertEqual(len(j2.castillo), 19)  # el rival sí robó una carta


if __name__ == "__main__":
    unittest.main()
