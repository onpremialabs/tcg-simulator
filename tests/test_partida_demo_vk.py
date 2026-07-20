"""Prueba de la herramienta de partida demo con mazos cargados: los efectos
extraídos (spec 006) disparan de verdad en una partida completa."""

import unittest

from herramientas.partida_demo_vk import generar


class TestPartidaDemoVK(unittest.TestCase):
    def test_los_efectos_extraidos_disparan(self):
        texto, disparos = generar(semilla=7, id_juego="mitos_del_sur")
        # La partida termina con ganador y su registro cita efectos de habilidad.
        self.assertIn("GANADOR:", texto)
        self.assertGreater(sum(disparos.values()), 0)
        # Con mazos cargados, en esta semilla disparan varios tipos distintos.
        self.assertGreaterEqual(len(disparos), 3)

    def test_reproducible(self):
        t1, d1 = generar(semilla=7, id_juego="mitos_del_sur")
        t2, d2 = generar(semilla=7, id_juego="mitos_del_sur")
        self.assertEqual(d1, d2)


if __name__ == "__main__":
    unittest.main()
