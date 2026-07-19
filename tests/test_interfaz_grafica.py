"""Prueba de humo de la interfaz pygame en modo headless (SDL dummy)."""

import os
import tempfile
import time
import unittest
from pathlib import Path

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")

import pygame

from criatures_tcg.interfaz_grafica.app import Aplicacion
from criatures_tcg.mazos import GestorMazos, TAMANO_MAZO

MAZO_PRUEBA = "Mazo de prueba"


class TestInterfazGrafica(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = Aplicacion()
        # En un checkout limpio no existe mazos.json: las pruebas arman su
        # propio mazo desde la colección importada, en una ruta temporal para
        # no tocar los mazos del usuario.
        cls._tmp = tempfile.TemporaryDirectory()
        cls.app.gestor_mazos = GestorMazos(Path(cls._tmp.name) / "mazos.json")
        cls.app.gestor_mazos.crear(MAZO_PRUEBA)
        for _ in range(17):
            cls.app.gestor_mazos.agregar_carta(MAZO_PRUEBA, "Oro", cls.app.coleccion)
        for nombre in cls.app.coleccion.importadas:
            if sum(cls.app.gestor_mazos.mazos[MAZO_PRUEBA].values()) >= TAMANO_MAZO:
                break
            cls.app.gestor_mazos.agregar_carta(MAZO_PRUEBA, nombre, cls.app.coleccion)

    @classmethod
    def tearDownClass(cls):
        pygame.quit()
        cls._tmp.cleanup()

    def test_seleccion_de_juego_renderiza(self):
        # Con dos juegos registrados, la selección de juego se dibuja y el
        # menú refleja el juego activo.
        from criatures_tcg.interfaz_grafica.escenas import (
            EscenaMenu, EscenaSeleccionJuego)
        self.assertIn("mitos_del_sur", self.app.registro.nombres())
        seleccion = EscenaSeleccionJuego(self.app)
        seleccion.dibujar(self.app.pantalla)  # no debe lanzar
        menu = EscenaMenu(self.app)
        menu.dibujar(self.app.pantalla)
        self.assertEqual(self.app.definicion.nombre, menu.app.definicion.nombre)

    def test_escenas_renderizan_sin_errores(self):
        from criatures_tcg.interfaz_grafica.escenas import (
            EscenaDuelo, EscenaMazos, EscenaMenu)
        for clase in (EscenaMenu, EscenaDuelo, EscenaMazos):
            escena = clase(self.app)
            escena.dibujar(self.app.pantalla)  # no debe lanzar

    def test_duelo_dos_jugadores_con_cortina_de_traspaso(self):
        from criatures_tcg.interfaz_grafica.tablero import ABANDONO, EscenaPartida
        mazo = list(self.app.gestor_mazos.mazos)[0]
        partida = EscenaPartida(self.app, mazo, nombre_mazo_rival=mazo, dos_jugadores=True)
        partida.saltar_pregame(0)  # auto-elige Oro de ambos y arranca el motor (J1 parte)
        try:
            controlador_j1 = partida.j1.controlador
            controlador_j2 = partida.j2.controlador

            def esperar_solicitud(controlador):
                limite = time.time() + 5
                while controlador.solicitud is None and time.time() < limite:
                    time.sleep(0.005)
                return controlador.solicitud

            # Turno del Jugador 1: se le pide bajar oro; lo respondemos todo.
            solicitud = esperar_solicitud(controlador_j1)
            self.assertIsNotNone(solicitud)
            duenio, _ = partida._solicitud_activa()
            self.assertIs(duenio, partida.j1)
            self.assertFalse(partida._hay_cortina(duenio))  # J1 ya es la perspectiva
            def respuesta_para(escena, jugador, solicitud):
                tabla = {"mulligan": False, "oro": True, "principal": None,
                         "atacantes": [], "bloqueos": {}, "guerra": None,
                         "anular": False, "cancelar": False, "fase": None,
                         "relampago": None, "activada": None}
                if solicitud.tipo == "descartar":
                    return jugador.mano[0]
                return tabla[solicitud.tipo]
            controlador_j1.responder(respuesta_para(partida, partida.j1, solicitud))
            # Responde por J1 hasta que la decisión pase al Jugador 2.
            limite = time.time() + 5
            while time.time() < limite and controlador_j2.solicitud is None:
                pendiente = controlador_j1.solicitud
                if pendiente is not None and pendiente is not solicitud:
                    solicitud = pendiente
                    controlador_j1.responder(respuesta_para(partida, partida.j1, solicitud))
                time.sleep(0.005)

            # Ahora decide el Jugador 2: debe aparecer la cortina de traspaso.
            solicitud_j2 = esperar_solicitud(controlador_j2)
            self.assertIsNotNone(solicitud_j2)
            duenio, _ = partida._solicitud_activa()
            self.assertIs(duenio, partida.j2)
            self.assertTrue(partida._hay_cortina(duenio))
            partida.dibujar(self.app.pantalla)  # la cortina se dibuja sin errores

            # El traspaso cambia la perspectiva y retira la cortina.
            partida.perspectiva = partida.j2
            self.assertFalse(partida._hay_cortina(duenio))
            partida.dibujar(self.app.pantalla)  # tablero desde el lado del J2
        finally:
            for controlador in (partida.j1.controlador, partida.j2.controlador):
                if controlador.solicitud is not None:
                    controlador.responder(ABANDONO)
            partida.hilo.join(timeout=5)
        self.assertFalse(partida.hilo.is_alive())

    def test_partida_grafica_llega_a_solicitud_y_renderiza(self):
        from criatures_tcg.interfaz_grafica.tablero import EscenaPartida
        partida = EscenaPartida(self.app, list(self.app.gestor_mazos.mazos)[0])
        partida.saltar_pregame(0)  # completa el pregame (Oro inicial) y arranca el motor
        # El motor (en su hilo) debe llegar a pedir una decisión al humano.
        limite = time.time() + 5
        while partida.controlador.solicitud is None and time.time() < limite:
            time.sleep(0.01)
        self.assertIsNotNone(partida.controlador.solicitud)
        partida.dibujar(self.app.pantalla)  # el tablero se dibuja sin errores
        # Abandonar termina el hilo del motor limpiamente.
        partida.controlador.responder(
            __import__("criatures_tcg.interfaz_grafica.tablero", fromlist=["ABANDONO"]).ABANDONO)
        partida.hilo.join(timeout=5)
        self.assertFalse(partida.hilo.is_alive())


if __name__ == "__main__":
    unittest.main()
