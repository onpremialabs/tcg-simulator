"""US1 (MVP): el modelo acepta la forma real de las cartas MyL y el importador
carga el set VK completo sin rechazos por forma, con su arte .jpg y conservando
el texto de reglas original.

Corpus: cartas/plantilla_cartas.xlsx (223 cartas de la edición Vikingos).
"""

from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from criatures_tcg.cartas import Aliado, Arma
from criatures_tcg.coleccion import Coleccion
from criatures_tcg.importador import importar

RAIZ = Path(__file__).resolve().parents[1]
CARPETA_CARTAS = RAIZ / "cartas"
TOTAL_VK = 223


class ImportacionVKSinRechazos(unittest.TestCase):
    def setUp(self) -> None:
        # Persistir en un directorio temporal para no tocar el repo.
        self._tmp = tempfile.TemporaryDirectory()
        self.col = Coleccion(carpeta_importadas=self._tmp.name)
        self.reporte = importar(CARPETA_CARTAS, self.col)

    def tearDown(self) -> None:
        self._tmp.cleanup()

    def test_sin_rechazos_por_forma(self) -> None:
        self.assertEqual(self.reporte.rechazadas, [],
                         f"Rechazos inesperados: {self.reporte.rechazadas[:5]}")

    def test_carga_las_223_cartas(self) -> None:
        self.assertEqual(len(self.reporte.creadas), TOTAL_VK)

    def test_arma_sin_fuerza_se_registra(self) -> None:
        # Mjölnir (VK 063) es un Arma; en MyL las Armas no llevan fuerza.
        self.assertIn("Mjölnir", self.col.importadas)
        carta = self.col.crear_carta("Mjölnir")
        self.assertIsInstance(carta, Arma)

    def test_aliado_fuerza_cero(self) -> None:
        # Fenris (VK 030) es un Aliado de fuerza 0.
        self.assertIn("Fenris", self.col.importadas)
        carta = self.col.crear_carta("Fenris")
        self.assertIsInstance(carta, Aliado)
        self.assertEqual(carta.fuerza, 0)

    def test_raza_accesible(self) -> None:
        carta = self.col.crear_carta("Thor el Defensor-SP")
        self.assertEqual(carta.raza, "Eterno")

    def test_texto_reglas_conservado(self) -> None:
        carta = self.col.crear_carta("Fenris")
        self.assertTrue(carta.texto_reglas.strip(),
                        "El texto de reglas original debe conservarse.")

    def test_miniatura_jpg_asociada(self) -> None:
        # FR-018 / SC-007: sin_imagen vacía para VK y cada carta con su .jpg.
        self.assertEqual(self.reporte.sin_imagen, [])
        carta = self.col.crear_carta("Fenris")
        self.assertIsNotNone(carta.imagen)
        self.assertTrue(str(carta.imagen).lower().endswith(".jpg"))


if __name__ == "__main__":
    unittest.main()
