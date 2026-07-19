"""Pruebas del contrato de definición de juego: validación de manifiestos,
registro tolerante a inválidos y parametrización del núcleo por definición."""

import json
import random
import tempfile
import unittest
from pathlib import Path

from criatures_tcg.coleccion import Coleccion
from criatures_tcg.controladores import ControladorIA
from criatures_tcg.definicion_juego import (DefinicionJuego, ErrorDeManifiesto,
                                            MITOS_DEL_SUR, RegistroJuegos,
                                            validar_manifiesto)
from criatures_tcg.importador import importar
from criatures_tcg.jugador import Jugador
from criatures_tcg.motor import Motor


MANIFIESTO_OK = {
    "id": "prueba", "nombre": "Juego de Prueba",
    "tamano_mazo": 30, "copias_maximas": 4, "mano_inicial": 5,
    "limite_mano": 6, "mulligans_maximos": 0, "recurso": "Chispa",
    "palabras_clave": ["furia", "relampago"], "efectos": ["robar", "botar_rival"],
}


class TestValidacionManifiesto(unittest.TestCase):
    def test_manifiesto_valido(self):
        d = validar_manifiesto(MANIFIESTO_OK, "prueba")
        self.assertEqual(d.id, "prueba")
        self.assertEqual(d.tamano_mazo, 30)
        self.assertEqual(d.recurso, "Chispa")
        self.assertEqual(set(d.palabras_clave), {"furia", "relampago"})

    def test_falta_id(self):
        datos = {k: v for k, v in MANIFIESTO_OK.items() if k != "id"}
        with self.assertRaises(ErrorDeManifiesto) as ctx:
            validar_manifiesto(datos, "x")
        self.assertIn("id", str(ctx.exception))
        self.assertIn("x", str(ctx.exception))

    def test_tamano_mazo_cero_falla(self):
        datos = {**MANIFIESTO_OK, "tamano_mazo": 0}
        with self.assertRaises(ErrorDeManifiesto) as ctx:
            validar_manifiesto(datos, "x")
        self.assertIn("tamano_mazo", str(ctx.exception))

    def test_mano_mayor_que_mazo_falla(self):
        datos = {**MANIFIESTO_OK, "tamano_mazo": 10, "mano_inicial": 20}
        with self.assertRaises(ErrorDeManifiesto) as ctx:
            validar_manifiesto(datos, "x")
        self.assertIn("mano_inicial", str(ctx.exception))

    def test_palabra_clave_inexistente_falla_con_opciones(self):
        datos = {**MANIFIESTO_OK, "palabras_clave": ["teletransporte"]}
        with self.assertRaises(ErrorDeManifiesto) as ctx:
            validar_manifiesto(datos, "x")
        mensaje = str(ctx.exception)
        self.assertIn("palabras_clave", mensaje)
        self.assertIn("teletransporte", mensaje)
        self.assertIn("Disponibles", mensaje)

    def test_efecto_inexistente_falla(self):
        datos = {**MANIFIESTO_OK, "efectos": ["hipnotizar"]}
        with self.assertRaises(ErrorDeManifiesto) as ctx:
            validar_manifiesto(datos, "x")
        self.assertIn("hipnotizar", str(ctx.exception))

    def test_tipo_incorrecto_falla(self):
        datos = {**MANIFIESTO_OK, "tamano_mazo": "muchas"}
        with self.assertRaises(ErrorDeManifiesto):
            validar_manifiesto(datos, "x")


class TestRegistro(unittest.TestCase):
    def _escribir(self, carpeta: Path, id_carpeta: str, datos) -> None:
        d = carpeta / id_carpeta
        d.mkdir(parents=True)
        (d / "juego.json").write_text(json.dumps(datos), encoding="utf-8")

    def test_descubre_varios_juegos(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            self._escribir(base, "uno", {**MANIFIESTO_OK, "id": "uno"})
            self._escribir(base, "dos", {**MANIFIESTO_OK, "id": "dos"})
            registro = RegistroJuegos(base)
            self.assertEqual(set(registro.nombres()), {"uno", "dos"})
            self.assertEqual(registro.errores, [])

    def test_manifiesto_roto_no_tumba_el_registro(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            self._escribir(base, "bueno", {**MANIFIESTO_OK, "id": "bueno"})
            malo = base / "malo"
            malo.mkdir()
            (malo / "juego.json").write_text("{ esto no es json", encoding="utf-8")
            registro = RegistroJuegos(base)
            self.assertIn("bueno", registro.nombres())
            self.assertEqual(len(registro.errores), 1)
            self.assertIn("malo", registro.errores[0])

    def test_id_duplicado_es_error(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            self._escribir(base, "a", {**MANIFIESTO_OK, "id": "repetido"})
            self._escribir(base, "b", {**MANIFIESTO_OK, "id": "repetido"})
            registro = RegistroJuegos(base)
            self.assertEqual(registro.nombres(), ["repetido"])
            self.assertTrue(any("duplicado" in e for e in registro.errores))

    def test_carpeta_vacia_cae_en_mitos_del_sur(self):
        with tempfile.TemporaryDirectory() as tmp:
            registro = RegistroJuegos(Path(tmp))
            self.assertEqual(registro.nombres(), [MITOS_DEL_SUR.id])
            self.assertIs(registro.por_defecto(), MITOS_DEL_SUR)


class TestParidadMitosDelSur(unittest.TestCase):
    def test_valores_historicos(self):
        # La definición por defecto conserva las constantes históricas del juego.
        self.assertEqual(MITOS_DEL_SUR.tamano_mazo, 50)
        self.assertEqual(MITOS_DEL_SUR.copias_maximas, 3)
        self.assertEqual(MITOS_DEL_SUR.mano_inicial, 8)
        self.assertEqual(MITOS_DEL_SUR.limite_mano, 8)
        self.assertEqual(MITOS_DEL_SUR.mulligans_maximos, 7)
        self.assertEqual(MITOS_DEL_SUR.recurso, "Oro")

    def test_manifiesto_del_repo_carga(self):
        # El juego real declarado en juegos/ carga sin errores.
        registro = RegistroJuegos()
        self.assertIn("mitos_del_sur", registro.nombres())
        d = registro.obtener("mitos_del_sur")
        self.assertEqual(d.tamano_mazo, 50)
        self.assertEqual(d.mano_inicial, 8)


class TestNucleoParametrizado(unittest.TestCase):
    def test_mazos_respeta_la_definicion(self):
        from criatures_tcg.coleccion import Coleccion
        from criatures_tcg import mazos as mod_mazos
        chico = DefinicionJuego(id="chico", nombre="Chico", tamano_mazo=10,
                                copias_maximas=2, recurso="Oro")
        col = Coleccion()
        conteo = {"Oro": 10}
        valido, _ = mod_mazos.validar(conteo, col, chico)
        self.assertTrue(valido)
        # 11 cartas ya no es válido con tamaño 10.
        valido, motivo = mod_mazos.validar({"Oro": 11}, col, chico)
        self.assertFalse(valido)
        self.assertIn("10", motivo)

    def test_jugador_usa_mano_inicial_de_su_definicion(self):
        from criatures_tcg.cartas import crear_oro
        from criatures_tcg.controladores import ControladorIA
        from criatures_tcg.jugador import Jugador
        corta = DefinicionJuego(id="corta", nombre="Corta", mano_inicial=3,
                                tamano_mazo=20, recurso="Oro")
        jugador = Jugador("A", [crear_oro() for _ in range(20)],
                          ControladorIA(), definicion=corta)
        jugador.preparar()
        self.assertEqual(len(jugador.mano), 3)


def _armar_mazo(coleccion: Coleccion, definicion: DefinicionJuego) -> list:
    """Mazo válido para el juego: recurso hasta ~40% y el resto repartido."""
    recursos = max(1, definicion.tamano_mazo * 2 // 5)
    mazo = [coleccion.crear_carta(definicion.recurso) for _ in range(recursos)]
    otros = [n for n in coleccion.nombres() if n != definicion.recurso]
    conteo: dict[str, int] = {}
    i = 0
    while len(mazo) < definicion.tamano_mazo and otros:
        nombre = otros[i % len(otros)]
        if conteo.get(nombre, 0) < definicion.copias_maximas:
            mazo.append(coleccion.crear_carta(nombre))
            conteo[nombre] = conteo.get(nombre, 0) + 1
        i += 1
        if i > definicion.tamano_mazo * 10:
            break
    return mazo


class TestJuegosRegistrados(unittest.TestCase):
    """FR-010: cada juego del repositorio carga y se juega de punta a punta."""

    def setUp(self):
        self.registro = RegistroJuegos()

    def test_no_hay_errores_de_manifiesto(self):
        self.assertEqual(self.registro.errores, [])

    def test_ambos_juegos_registrados(self):
        self.assertIn("mitos_del_sur", self.registro.nombres())
        self.assertIn("duelo_rapido", self.registro.nombres())

    def test_cada_juego_completa_una_partida(self):
        for id_juego in self.registro.nombres():
            with self.subTest(juego=id_juego):
                definicion = self.registro.obtener(id_juego)
                coleccion = Coleccion(definicion=definicion)
                importar(definicion.carpeta_cartas, coleccion)
                self.assertGreater(len(coleccion.nombres()), 1,
                                   f"{id_juego} sin cartas")
                random.seed(0)
                j1 = Jugador("J1", _armar_mazo(coleccion, definicion),
                             ControladorIA(), definicion=definicion)
                j2 = Jugador("J2", _armar_mazo(coleccion, definicion),
                             ControladorIA(), definicion=definicion)
                motor = Motor(j1, j2, silencioso=True, definicion=definicion)
                ganador = motor.jugar_partida()
                self.assertIsNotNone(ganador, f"{id_juego} sin ganador")
                self.assertLess(motor.turno_numero, definicion.limite_turnos)

    def test_duelo_rapido_usa_sus_limites(self):
        definicion = self.registro.obtener("duelo_rapido")
        self.assertEqual(definicion.tamano_mazo, 30)
        self.assertEqual(definicion.mano_inicial, 5)
        self.assertEqual(definicion.mulligans_maximos, 0)
        self.assertEqual(definicion.recurso, "Chispa")


if __name__ == "__main__":
    unittest.main()
