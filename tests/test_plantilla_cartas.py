"""Pruebas del escritor determinista de la plantilla de cartas.

El escritor (`herramientas/escribir_plantilla.py`) no lee imágenes ni usa OCR:
recibe cartas ya estructuradas y produce el `.xlsx`. Aquí se verifica ese
contrato determinista.
"""

import importlib.util
import sys
import tempfile
import unittest
from pathlib import Path

from openpyxl import load_workbook

BASE_DIR = Path(__file__).resolve().parent.parent
RUTA_ESCRITOR = BASE_DIR / "herramientas" / "escribir_plantilla.py"

_spec = importlib.util.spec_from_file_location("escribir_plantilla", RUTA_ESCRITOR)
escribir_plantilla = importlib.util.module_from_spec(_spec)
sys.modules["escribir_plantilla"] = escribir_plantilla
_spec.loader.exec_module(escribir_plantilla)

RUTA_EXPORTADOR = BASE_DIR / "herramientas" / "exportar_para_importador.py"
_spec_exp = importlib.util.spec_from_file_location("exportar_para_importador", RUTA_EXPORTADOR)
exportar_para_importador = importlib.util.module_from_spec(_spec_exp)
sys.modules["exportar_para_importador"] = exportar_para_importador
_spec_exp.loader.exec_module(exportar_para_importador)

from criatures_tcg.coleccion import Coleccion  # noqa: E402
from criatures_tcg.importador import importar  # noqa: E402


CARTA_TALISMAN = {
    "archivo": "VK 001 - 220.jpg",
    "nombre": "Demonios del Norte",
    "tipo": "Talismán",
    "coste": "2",
    "habilidad": "Única, exhumar. Demonios del Norte no puede ser anulado.",
    "descripcion": "Temerarios azotan los gélidos parajes del ártico...",
    "ilustrador": "Trejoe",
    "edicion": "VK",
    "numero": "1/220",
    "rareza": "UR",
}

CARTA_ALIADO = {
    "archivo": "VK 003 - 220.jpg",
    "nombre": "Thor el Defensor-SP",
    "tipo": "Aliado",
    "coste": "3",
    "fuerza": "6",
    "raza": "Eterno",
    "habilidad": "Única, inmunidad.",
    "ilustrador": "Darío Díaz",
    "edicion": "VK",
    "numero": "3/220",
    "rareza": "SP",
}


class TestEscribirPlantilla(unittest.TestCase):
    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self.salida = Path(self._dir.name) / "plantilla_cartas.xlsx"

    def tearDown(self):
        self._dir.cleanup()

    def _filas(self):
        libro = load_workbook(self.salida)
        return list(libro.active.iter_rows(values_only=True))

    def test_encabezados_en_orden(self):
        escribir_plantilla.escribir_plantilla([], self.salida)
        encabezados = self._filas()[0]
        self.assertEqual(list(encabezados), escribir_plantilla.COLUMNAS)

    def test_escribe_una_fila_por_carta(self):
        escribir_plantilla.escribir_plantilla([CARTA_TALISMAN, CARTA_ALIADO], self.salida)
        filas = self._filas()
        self.assertEqual(len(filas), 3)  # encabezado + 2 cartas

    def test_mapea_campos_a_columnas(self):
        escribir_plantilla.escribir_plantilla([CARTA_ALIADO], self.salida)
        fila = self._filas()[1]
        # Orden: archivo, nombre, tipo, coste, fuerza, raza, habilidad, descrip,
        # ilustrador, edición, número, rareza.
        self.assertEqual(fila[0], "VK 003 - 220.jpg")
        self.assertEqual(fila[1], "Thor el Defensor-SP")
        self.assertEqual(fila[2], "Aliado")
        self.assertEqual(fila[3], "3")
        self.assertEqual(fila[4], "6")
        self.assertEqual(fila[5], "Eterno")
        self.assertEqual(fila[11], "SP")

    def test_campos_faltantes_quedan_vacios(self):
        # `fila_desde_carta` es una función pura: los campos ausentes son "".
        fila = escribir_plantilla.fila_desde_carta(CARTA_TALISMAN)
        self.assertEqual(fila[4], "")  # fuerza
        self.assertEqual(fila[5], "")  # raza
        self.assertEqual(fila[8], "Trejoe")  # ilustrador

    def test_celda_vacia_en_xlsx(self):
        # openpyxl representa la celda vacía como None al releer.
        escribir_plantilla.escribir_plantilla([CARTA_TALISMAN], self.salida)
        fila = self._filas()[1]
        self.assertIn(fila[4], ("", None))  # fuerza vacía

    def test_regenera_desde_cero(self):
        escribir_plantilla.escribir_plantilla([CARTA_TALISMAN, CARTA_ALIADO], self.salida)
        # Segunda pasada con una sola carta: la lista es la fuente de verdad.
        escribir_plantilla.escribir_plantilla([CARTA_TALISMAN], self.salida)
        filas = self._filas()
        self.assertEqual(len(filas), 2)  # encabezado + 1 carta
        self.assertEqual(filas[1][1], "Demonios del Norte")


CARTA_IMPORTABLE = {
    "archivo": "bestia-de-prueba.png",
    "nombre": "Bestia de Prueba",
    "tipo": "Aliado",
    "coste": "2",
    "fuerza": "3",
    "raza": "Bestia",
    "habilidad": "",
    "descripcion": "Una fiera de laboratorio.",
}


class TestImportadorAceptaPlantilla(unittest.TestCase):
    """Parte (a): el importador entiende los encabezados verbosos de la plantilla."""

    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self.carpeta = Path(self._dir.name)
        # Imagen a la que apunta la columna "Nombre de Archivo (Índice)".
        (self.carpeta / "bestia-de-prueba.png").write_bytes(b"")

    def tearDown(self):
        self._dir.cleanup()

    def test_importa_plantilla_verbosa(self):
        escribir_plantilla.escribir_plantilla(
            [CARTA_IMPORTABLE], self.carpeta / "plantilla_cartas.xlsx")
        reporte = importar(self.carpeta, Coleccion(carpeta_importadas=self.carpeta))
        self.assertTrue(reporte.exito, reporte.resumen())
        self.assertIn("Bestia de Prueba", reporte.creadas)
        # La columna "Nombre de Archivo (Índice)" se mapeó a la imagen (no quedó
        # como "sin imagen").
        self.assertNotIn("Bestia de Prueba", reporte.sin_imagen)


class TestExportarParaImportador(unittest.TestCase):
    """Parte (b): traducir la plantilla al .xlsx canónico del importador."""

    def setUp(self):
        self._dir = tempfile.TemporaryDirectory()
        self.carpeta = Path(self._dir.name)
        self.plantilla = self.carpeta / "plantilla_cartas.xlsx"
        self.salida = self.carpeta / "cartas_importador.xlsx"

    def tearDown(self):
        self._dir.cleanup()

    def test_columnas_canonicas_y_mapeo(self):
        escribir_plantilla.escribir_plantilla([CARTA_IMPORTABLE], self.plantilla)
        exportar_para_importador.exportar(self.plantilla, self.salida)
        filas = list(load_workbook(self.salida).active.iter_rows(values_only=True))
        self.assertEqual(
            list(filas[0]), exportar_para_importador.COLUMNAS_IMPORTADOR)
        fila = dict(zip(filas[0], filas[1]))
        self.assertEqual(fila["nombre"], "Bestia de Prueba")
        self.assertEqual(fila["tipo"], "Aliado")
        self.assertEqual(fila["fuerza"], "3")
        # "Nombre de Archivo (Índice)" → columna imagen del importador.
        self.assertEqual(fila["imagen"], "bestia-de-prueba.png")

    def test_salida_es_importable(self):
        escribir_plantilla.escribir_plantilla([CARTA_IMPORTABLE], self.plantilla)
        exportar_para_importador.exportar(self.plantilla, self.salida)
        self.plantilla.unlink()  # deja solo el .xlsx exportado en la carpeta
        (self.carpeta / "bestia-de-prueba.png").write_bytes(b"")
        reporte = importar(self.carpeta, Coleccion(carpeta_importadas=self.carpeta))
        self.assertTrue(reporte.exito, reporte.resumen())
        self.assertIn("Bestia de Prueba", reporte.creadas)


if __name__ == "__main__":
    unittest.main()
