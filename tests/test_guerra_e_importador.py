"""Pruebas de la Guerra de Talismanes, la Anulación y el importador de cartas."""

import tempfile
import unittest
from pathlib import Path

from criatures_tcg.cartas import (JUGABLE, PENDIENTE, TIPO_ALIADO, TIPO_ARMA,
                                  TIPO_TALISMAN, TIPO_TOTEM, crear_oro)
from criatures_tcg.coleccion import Coleccion
from criatures_tcg.controladores import ControladorIA
from criatures_tcg.importador import importar, normalizar
from criatures_tcg.jugador import Jugador
from criatures_tcg.motor import Motor
from criatures_tcg.vocabulario import ErrorDeVocabulario, parsear
from tests._cartas_prueba import (crear_camahueto, crear_cuero, crear_kalku,
                                  crear_nguillatun, crear_trafuca)


def motor_simple(castillo_cartas: int = 10):
    j1 = Jugador("A", [crear_oro() for _ in range(castillo_cartas)], ControladorIA())
    j2 = Jugador("B", [crear_oro() for _ in range(castillo_cartas)], ControladorIA())
    return Motor(j1, j2, silencioso=True), j1, j2


class ControladorGuion(ControladorIA):
    """IA con un guion de talismanes a jugar durante la Guerra."""

    def __init__(self, talismanes=None):
        self.talismanes = list(talismanes or [])
        self.veces_consultado = 0

    def elegir_talisman_guerra(self, motor, jugador, jugables):
        self.veces_consultado += 1
        for carta in self.talismanes:
            if carta in jugables:
                self.talismanes.remove(carta)
                return carta
        return None


class TestGuerraDeTalismanes(unittest.TestCase):
    def test_defensor_puede_matar_al_atacante_antes_del_dano(self):
        motor, j1, j2 = motor_simple(castillo_cartas=10)
        kalku = crear_kalku()
        j2.controlador = ControladorGuion([kalku])
        j2.mano.append(kalku)
        j2.reserva_oro = [crear_oro() for _ in range(3)]

        atacante = crear_cuero()  # F3: objetivo válido del Kalku
        atacante.mareo = False
        j1.linea_defensa.append(atacante)
        motor.fase_batalla(j1)

        self.assertGreater(j2.controlador.veces_consultado, 0)  # el defensor fue consultado
        self.assertIn(atacante, j1.cementerio)                  # murió en la Guerra
        self.assertEqual(len(j2.castillo), 10)                  # el castillo no sufrió daño

    def test_guerra_alterna_hasta_doble_pase(self):
        motor, j1, j2 = motor_simple()
        j1.controlador = ControladorGuion()
        j2.controlador = ControladorGuion([])
        # El atacante también tiene un talismán jugable, así que es consultado.
        from tests._cartas_prueba import crear_machitun
        j1.mano.append(crear_machitun())
        j1.reserva_oro = [crear_oro(), crear_oro()]
        nguillatun = crear_nguillatun()
        j2.mano.append(nguillatun)
        j2.reserva_oro = [crear_oro(), crear_oro()]
        atacante = crear_cuero()
        atacante.mareo = False
        j1.linea_defensa.append(atacante)
        # El defensor juega su talismán en la guerra y luego ambos pasan.
        j2.controlador.talismanes = [nguillatun]
        motor.fase_batalla(j1)
        self.assertIn(nguillatun, j2.cementerio)   # se jugó durante la batalla
        self.assertGreaterEqual(j1.controlador.veces_consultado, 1)  # el atacante también participa


class TestAnulacion(unittest.TestCase):
    def test_anula_carta_cara_del_rival(self):
        motor, j1, j2 = motor_simple()
        trafuca = crear_trafuca()
        j2.mano.append(trafuca)
        j2.reserva_oro = [crear_oro(), crear_oro()]

        camahueto = crear_camahueto()  # coste 5: la IA lo anula
        j1.mano.append(camahueto)
        j1.reserva_oro = [crear_oro() for _ in range(5)]
        self.assertTrue(motor.jugar_carta(j1, camahueto))

        self.assertNotIn(camahueto, j1.aliados)      # nunca entró en juego
        self.assertIn(camahueto, j1.cementerio)      # fue al cementerio sin efecto
        self.assertIn(trafuca, j2.cementerio)        # la anulación se consumió
        self.assertEqual(len(j2.oro_pagado), 2)      # y se pagó
        self.assertEqual(len(j1.oro_pagado), 5)      # el coste anulado no se devuelve

    def test_no_anula_cartas_baratas(self):
        motor, j1, j2 = motor_simple()
        j2.mano.append(crear_trafuca())
        j2.reserva_oro = [crear_oro(), crear_oro()]
        cuero = crear_cuero()  # coste 3: la IA no gasta el Trafuca
        j1.mano.append(cuero)
        j1.reserva_oro = [crear_oro() for _ in range(3)]
        motor.jugar_carta(j1, cuero)
        self.assertIn(cuero, j1.linea_defensa)

    def test_anulacion_no_se_juega_proactivamente(self):
        motor, j1, _ = motor_simple()
        trafuca = crear_trafuca()
        j1.mano.append(trafuca)
        j1.reserva_oro = [crear_oro(), crear_oro()]
        self.assertFalse(motor.jugar_carta(j1, trafuca))
        self.assertIn(trafuca, j1.mano)


class TestVocabulario(unittest.TestCase):
    def test_parsea_habilidades_validas(self):
        piezas = parsear("al_entrar:robar(1); imbloqueable")
        self.assertEqual(len(piezas["habilidades"]), 1)
        self.assertTrue(piezas["imbloqueable"])

    def test_continua_con_raza(self):
        piezas = parsear("continua:fuerza_aliados(2, raza=Bestia)")
        self.assertEqual(piezas["bono_continuo"], {"fuerza_aliados": 2, "raza": "Bestia"})

    def test_rechaza_lo_desconocido(self):
        with self.assertRaises(ErrorDeVocabulario):
            parsear("al_entrar:invocar_dragon(3)")


class TestImportador(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.carpeta = Path(self._tmp.name)
        self.coleccion = Coleccion(self.carpeta)

    def tearDown(self):
        self._tmp.cleanup()

    def _escribir_planilla(self, filas: list[str]) -> None:
        encabezado = "nombre,tipo,coste,fuerza,raza,habilidad,descripcion,imagen"
        (self.carpeta / "cartas.csv").write_text(
            "\n".join([encabezado] + filas), encoding="utf-8")

    def test_importa_y_mapea_imagen_por_nombre_de_archivo(self):
        (self.carpeta / "guardian-del-bosque.png").write_bytes(b"png")
        self._escribir_planilla(
            ["Guardián del Bosque,Aliado,4,4,Bestia,al_entrar:robar(1),,"])
        reporte = importar(self.carpeta, self.coleccion)
        self.assertEqual(reporte.creadas, ["Guardián del Bosque"])
        carta = self.coleccion.crear_carta("Guardián del Bosque")
        self.assertEqual(carta.tipo, TIPO_ALIADO)
        self.assertEqual(carta.raza, "Bestia")
        self.assertTrue(carta.imagen.endswith("guardian-del-bosque.png"))
        self.assertEqual(len(carta.habilidades), 1)

    def test_todos_los_tipos_y_reporte(self):
        (self.carpeta / "Hacha Vieja.jpg").write_bytes(b"jpg")
        (self.carpeta / "suelta.png").write_bytes(b"png")
        self._escribir_planilla([
            "Hacha Vieja,Arma,2,2,,,,",
            'Piedra Santa,Tótem,3,,,"continua:fuerza_aliados(1, raza=Bestia)",,',
            "Conjuro,Talismán,2,,,al_jugar:recuperar(3),,",
            "Malo,Hechizo,1,,,,,",                    # tipo inválido: se rechaza
            "Peor,Aliado,2,2,,al_entrar:volar(1),,",  # habilidad no soportada: pendiente
        ])
        reporte = importar(self.carpeta, self.coleccion)
        # 'Peor' ya no se rechaza: su habilidad aún no soportada degrada a
        # pendiente (no se fabrica comportamiento). Solo el tipo inválido se rechaza.
        self.assertEqual(len(reporte.creadas), 4)
        self.assertEqual(len(reporte.rechazadas), 1)
        self.assertFalse(reporte.exito)
        self.assertIn("suelta.png", reporte.imagenes_huerfanas)
        self.assertEqual(self.coleccion.crear_carta("Hacha Vieja").tipo, TIPO_ARMA)
        self.assertEqual(self.coleccion.crear_carta("Hacha Vieja").bono_fuerza, 2)
        piedra = self.coleccion.crear_carta("Piedra Santa")
        self.assertEqual(piedra.tipo, TIPO_TOTEM)
        self.assertEqual(piedra.bono_continuo["raza"], "Bestia")
        self.assertEqual(piedra.estado_jugabilidad, JUGABLE)
        self.assertEqual(self.coleccion.crear_carta("Conjuro").tipo, TIPO_TALISMAN)
        # 'Peor' entra como pendiente y conserva su texto de reglas original.
        peor = self.coleccion.crear_carta("Peor")
        self.assertEqual(peor.estado_jugabilidad, PENDIENTE)
        self.assertEqual(peor.habilidades, [])
        self.assertEqual(peor.texto_reglas, "al_entrar:volar(1)")

    def test_reimportar_es_idempotente(self):
        self._escribir_planilla(["Guardián del Bosque,Aliado,4,4,Bestia,,,"])
        importar(self.carpeta, self.coleccion)
        self._escribir_planilla(["Guardián del Bosque,Aliado,5,5,Bestia,,,"])
        reporte = importar(self.carpeta, self.coleccion)
        self.assertEqual(reporte.actualizadas, ["Guardián del Bosque"])
        self.assertEqual(reporte.creadas, [])
        self.assertEqual(self.coleccion.crear_carta("Guardián del Bosque").coste, 5)
        self.assertEqual(len(self.coleccion.importadas), 1)

    def test_no_pisa_la_carta_oro(self):
        # 'Oro' es la única carta no importada: no puede sobreescribirse.
        self._escribir_planilla(["Oro,Oro,0,,,,,"])
        reporte = importar(self.carpeta, self.coleccion)
        self.assertEqual(len(reporte.rechazadas), 1)

    def test_importa_desde_xlsx(self):
        import openpyxl
        libro = openpyxl.Workbook()
        hoja = libro.active
        hoja.append(["nombre", "tipo", "coste", "fuerza", "raza", "habilidad"])
        hoja.append(["Espíritu del Lago", "Aliado", 3, 2, "Espíritu", "imbloqueable"])
        libro.save(self.carpeta / "cartas.xlsx")
        reporte = importar(self.carpeta, self.coleccion)
        self.assertEqual(reporte.creadas, ["Espíritu del Lago"])
        self.assertTrue(self.coleccion.crear_carta("Espíritu del Lago").imbloqueable)

    def test_normalizar_nombres(self):
        self.assertEqual(normalizar("El Trauco Negro"), "el-trauco-negro")
        self.assertEqual(normalizar("Cai-Cai Vilú"), "cai-cai-vilu")

    def test_carta_importada_puede_entrar_a_un_mazo(self):
        from criatures_tcg.mazos import GestorMazos
        self._escribir_planilla(["Guardián del Bosque,Aliado,4,4,Bestia,,,"])
        importar(self.carpeta, self.coleccion)
        gestor = GestorMazos(self.carpeta / "mazos.json")
        gestor.crear("Con Importada")  # mazo vacío
        exito, _ = gestor.agregar_carta("Con Importada", "Guardián del Bosque", self.coleccion)
        self.assertTrue(exito)
        # Se completa a 50 con Oros (recurso base) y la importada queda dentro.
        for _ in range(49):
            gestor.agregar_carta("Con Importada", "Oro", self.coleccion)
        mazo = gestor.construir_mazo("Con Importada", self.coleccion)
        self.assertEqual(len(mazo), 50)
        self.assertIn("Guardián del Bosque", [c.nombre for c in mazo])


if __name__ == "__main__":
    unittest.main()


class TestRemocionYDestierro(unittest.TestCase):
    def test_remover_no_dispara_al_morir(self):
        from tests._cartas_prueba import crear_colocolo, crear_soplo_olvido
        motor, j1, j2 = motor_simple()
        victima = crear_colocolo()  # su "al morir" robaría 1 carta
        j2.linea_defensa.append(victima)
        soplo = crear_soplo_olvido()
        j1.mano.append(soplo)
        j1.reserva_oro = [crear_oro() for _ in range(3)]
        motor.jugar_carta(j1, soplo)
        self.assertIn(victima, j2.remocion)          # retirado del juego
        self.assertNotIn(victima, j2.cementerio)     # no murió
        self.assertEqual(len(j2.mano), 0)            # "al morir" NO se disparó

    def test_desterrar_va_al_destierro_con_sus_armas_al_cementerio(self):
        from tests._cartas_prueba import crear_cuchillo_machi
        motor, j1, _ = motor_simple()
        aliado = crear_cuero()
        arma = crear_cuchillo_machi()
        aliado.armas.append(arma)
        j1.linea_defensa.append(aliado)
        motor.desterrar_aliado(j1, aliado)
        self.assertIn(aliado, j1.destierro)
        self.assertIn(arma, j1.cementerio)   # las armas mueren con la salida
        self.assertNotIn(aliado, j1.aliados)

    def test_vocabulario_remover_y_desterrar(self):
        piezas = parsear("al_jugar:remover_debil(2); al_entrar:desterrar_debil(1)")
        self.assertEqual(len(piezas["habilidades"]), 2)
