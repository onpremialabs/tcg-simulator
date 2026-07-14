"""Prueba de humo de la interfaz pygame en modo headless (SDL dummy)."""

import os
import time
import unittest

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")

import pygame

from criatures_tcg.interfaz_grafica.app import Aplicacion


class TestInterfazGrafica(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = Aplicacion(ruta_perfil="perfil_prueba_gui.json")

    @classmethod
    def tearDownClass(cls):
        pygame.quit()
        from pathlib import Path
        Path("perfil_prueba_gui.json").unlink(missing_ok=True)

    def test_escenas_renderizan_sin_errores(self):
        from criatures_tcg.interfaz_grafica.escenas import (
            EscenaArbol, EscenaMazos, EscenaMenu, EscenaNuevaCarta)
        for clase in (EscenaMenu, EscenaMazos, EscenaNuevaCarta, EscenaArbol):
            escena = clase(self.app)
            escena.dibujar(self.app.pantalla)  # no debe lanzar

    def test_partida_grafica_llega_a_solicitud_y_renderiza(self):
        from criatures_tcg.interfaz_grafica.tablero import EscenaPartida
        partida = EscenaPartida(self.app, list(self.app.gestor_mazos.mazos)[0])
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
