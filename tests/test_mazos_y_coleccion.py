"""Pruebas de la colección, cartas personalizadas con PNG y gestor de mazos."""

import tempfile
import unittest
from pathlib import Path

from criatures_tcg.coleccion import Coleccion
from criatures_tcg import mazos as mod_mazos
from criatures_tcg.mazos import GestorMazos, NOMBRE_MAZO_BASICO


class TestColeccion(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.carpeta = Path(self._tmp.name)
        self.coleccion = Coleccion(self.carpeta)

    def tearDown(self):
        self._tmp.cleanup()

    def test_cartas_base_disponibles(self):
        self.assertIn("Trauco", self.coleccion.nombres())
        carta = self.coleccion.crear_carta("Trauco")
        self.assertEqual(carta.fuerza, 3)

    def test_crear_personalizada_con_png(self):
        png = self.carpeta / "mi_criatura.png"
        png.write_bytes(b"png falso")
        exito, _ = self.coleccion.crear_personalizada(
            "Nahuelito", coste=4, fuerza=4, habilidad="feroz", imagen=str(png))
        self.assertTrue(exito)
        carta = self.coleccion.crear_carta("Nahuelito")
        self.assertEqual(carta.imagen, str(png))
        self.assertEqual(len(carta.habilidades), 1)
        # Persiste: otra instancia de la colección la ve.
        recargada = Coleccion(self.carpeta)
        self.assertTrue(recargada.existe("Nahuelito"))

    def test_espectral_es_imbloqueable(self):
        self.coleccion.crear_personalizada("Fantasma", 2, 2, "espectral")
        self.assertTrue(self.coleccion.crear_carta("Fantasma").imbloqueable)

    def test_rechaza_nombres_duplicados_y_stats_invalidos(self):
        self.assertFalse(self.coleccion.crear_personalizada("Trauco", 2, 2)[0])
        self.assertFalse(self.coleccion.crear_personalizada("", 2, 2)[0])
        self.assertFalse(self.coleccion.crear_personalizada("X", 0, 2)[0])
        self.assertFalse(self.coleccion.crear_personalizada("X", 2, 99)[0])

    def test_lista_imagenes_png(self):
        (self.carpeta / "a.png").write_bytes(b"x")
        (self.carpeta / "b.txt").write_bytes(b"x")
        nombres = [p.name for p in self.coleccion.imagenes_disponibles()]
        self.assertEqual(nombres, ["a.png"])


class TestMazos(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.carpeta = Path(self._tmp.name)
        self.coleccion = Coleccion(self.carpeta / "personalizadas")
        self.gestor = GestorMazos(self.carpeta / "mazos.json")

    def tearDown(self):
        self._tmp.cleanup()

    def test_mazo_basico_valido(self):
        conteo = self.gestor.mazos[NOMBRE_MAZO_BASICO]
        valido, motivo = mod_mazos.validar(conteo, self.coleccion)
        self.assertTrue(valido, motivo)
        self.assertEqual(len(self.gestor.construir_mazo(NOMBRE_MAZO_BASICO, self.coleccion)), 50)

    def test_basico_no_editable(self):
        exito, _ = self.gestor.agregar_carta(NOMBRE_MAZO_BASICO, "Trauco", self.coleccion)
        self.assertFalse(exito)

    def test_editar_mazo_propio(self):
        self.gestor.crear("Mi Mazo")
        exito, _ = self.gestor.agregar_carta("Mi Mazo", "Trauco", self.coleccion)
        self.assertTrue(exito)
        self.assertEqual(self.gestor.mazos["Mi Mazo"]["Trauco"], 3)
        # Límite de 3 copias.
        exito, _ = self.gestor.agregar_carta("Mi Mazo", "Trauco", self.coleccion)
        self.assertFalse(exito)
        self.gestor.quitar_carta("Mi Mazo", "Trauco")
        self.assertEqual(self.gestor.mazos["Mi Mazo"]["Trauco"], 2)

    def test_carta_personalizada_entra_al_mazo(self):
        self.coleccion.crear_personalizada("Nahuelito", 4, 4)
        self.gestor.crear("Con Personalizada")
        self.gestor.quitar_carta("Con Personalizada", "El Cuero")
        exito, _ = self.gestor.agregar_carta("Con Personalizada", "Nahuelito", self.coleccion)
        self.assertTrue(exito)
        mazo = self.gestor.construir_mazo("Con Personalizada", self.coleccion)
        self.assertEqual(len(mazo), 50)
        self.assertIn("Nahuelito", [c.nombre for c in mazo])

    def test_persistencia_de_mazos(self):
        self.gestor.crear("Persistente")
        self.gestor.agregar_carta("Persistente", "Oro", self.coleccion)
        recargado = GestorMazos(self.carpeta / "mazos.json")
        self.assertIn("Persistente", recargado.nombres())
        self.assertEqual(recargado.mazos["Persistente"]["Oro"], 19)


class TestMigracion(unittest.TestCase):
    def test_mazo_antiguo_de_40_se_rellena_con_oros(self):
        import json
        with tempfile.TemporaryDirectory() as carpeta:
            ruta = Path(carpeta) / "mazos.json"
            ruta.write_text(json.dumps({"Viejo": {"Oro": 14, "Trauco": 3, "El Cuero": 3,
                                                  "Alicanto": 3, "Pincoya": 3, "Fiura": 3,
                                                  "Colo Colo": 3, "Chonchón": 3,
                                                  "Peuchén": 3, "Invunche": 1, "Camahueto": 1}}))
            gestor = GestorMazos(ruta)
            conteo = gestor.mazos["Viejo"]
            self.assertEqual(sum(conteo.values()), 50)
            coleccion = Coleccion(Path(carpeta) / "personalizadas")
            valido, motivo = mod_mazos.validar(conteo, coleccion)
            self.assertTrue(valido, motivo)


if __name__ == "__main__":
    unittest.main()
