"""Pruebas de la colección importada y el gestor de mazos."""

import json
import tempfile
import unittest
from pathlib import Path

from criatures_tcg.coleccion import Coleccion
from criatures_tcg import mazos as mod_mazos
from criatures_tcg.mazos import GestorMazos


class TestColeccion(unittest.TestCase):
    def setUp(self):
        # Colección real: carga las cartas importadas de cartas/ + el Oro base.
        self.coleccion = Coleccion()

    def test_oro_siempre_disponible(self):
        self.assertTrue(self.coleccion.existe("Oro"))
        self.assertEqual(self.coleccion.crear_carta("Oro").tipo, "Oro")

    def test_carga_cartas_importadas(self):
        self.assertGreater(len(self.coleccion.importadas), 0)
        nombre = next(iter(self.coleccion.importadas))
        carta = self.coleccion.crear_carta(nombre)
        self.assertEqual(carta.nombre, nombre)

    def test_carta_desconocida_falla(self):
        with self.assertRaises(KeyError):
            self.coleccion.crear_carta("Carta Que No Existe")


class TestMazos(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.carpeta = Path(self._tmp.name)
        self.coleccion = Coleccion()
        self.gestor = GestorMazos(self.carpeta / "mazos.json")
        # Una carta importada sin límite especial de copias ('unica' permite
        # una sola y 'mercenario' es libre) para las pruebas de edición.
        self.carta = next(
            n for n in self.coleccion.importadas
            if not (self.coleccion.palabras_clave_de(n) & {"unica", "mercenario"}))

    def tearDown(self):
        self._tmp.cleanup()

    def test_crear_mazo_vacio_y_completar_con_oros(self):
        self.gestor.crear("Mi Mazo")
        self.assertEqual(self.gestor.mazos["Mi Mazo"], {})
        for _ in range(50):
            self.gestor.agregar_carta("Mi Mazo", "Oro", self.coleccion)
        valido, motivo = mod_mazos.validar(self.gestor.mazos["Mi Mazo"], self.coleccion)
        self.assertTrue(valido, motivo)
        self.assertEqual(len(self.gestor.construir_mazo("Mi Mazo", self.coleccion)), 50)

    def test_editar_mazo_respeta_limite_de_copias(self):
        self.gestor.crear("Mi Mazo")
        for _ in range(3):
            exito, _ = self.gestor.agregar_carta("Mi Mazo", self.carta, self.coleccion)
            self.assertTrue(exito)
        self.assertEqual(self.gestor.mazos["Mi Mazo"][self.carta], 3)
        # Cuarta copia: rechazada (máximo 3).
        exito, _ = self.gestor.agregar_carta("Mi Mazo", self.carta, self.coleccion)
        self.assertFalse(exito)
        self.gestor.quitar_carta("Mi Mazo", self.carta)
        self.assertEqual(self.gestor.mazos["Mi Mazo"][self.carta], 2)

    def test_oro_no_tiene_limite(self):
        self.gestor.crear("Mazo Oro")
        for _ in range(20):
            exito, _ = self.gestor.agregar_carta("Mazo Oro", "Oro", self.coleccion)
            self.assertTrue(exito)
        self.assertEqual(self.gestor.mazos["Mazo Oro"]["Oro"], 20)

    def test_persistencia_de_mazos(self):
        self.gestor.crear("Persistente")
        for _ in range(50):
            self.gestor.agregar_carta("Persistente", "Oro", self.coleccion)
        recargado = GestorMazos(self.carpeta / "mazos.json")
        self.assertIn("Persistente", recargado.nombres())
        self.assertEqual(recargado.mazos["Persistente"]["Oro"], 50)


class TestMigracion(unittest.TestCase):
    def test_mazo_antiguo_se_rellena_con_oros(self):
        with tempfile.TemporaryDirectory() as carpeta:
            ruta = Path(carpeta) / "mazos.json"
            ruta.write_text(json.dumps({"Viejo": {"Oro": 40}}))
            gestor = GestorMazos(ruta)
            conteo = gestor.mazos["Viejo"]
            self.assertEqual(sum(conteo.values()), 50)  # rellenado con Oros
            valido, motivo = mod_mazos.validar(conteo, Coleccion())
            self.assertTrue(valido, motivo)


if __name__ == "__main__":
    unittest.main()
