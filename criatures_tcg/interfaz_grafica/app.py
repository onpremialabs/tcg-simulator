"""Aplicación pygame: ventana, bucle principal y estado compartido."""

from __future__ import annotations

import pygame

from ..definicion_juego import RegistroJuegos
from ..sesion import ContextoJuego
from . import dibujo


class Aplicacion:
    def __init__(self):
        pygame.init()
        self.reloj = pygame.time.Clock()
        self.terminar = False

        # Registro de juegos y contexto (colección + mazos por juego).
        self.registro = RegistroJuegos()
        self.usar_juego(self.registro.por_defecto().id)

        try:
            # Redimensionable y con escalado: se adapta a pantallas pequeñas
            # conservando la resolución lógica (el input no cambia).
            self.pantalla = pygame.display.set_mode(
                (dibujo.ANCHO, dibujo.ALTO), pygame.RESIZABLE | pygame.SCALED)
        except pygame.error:
            self.pantalla = pygame.display.set_mode((dibujo.ANCHO, dibujo.ALTO))

        # Si hay varios juegos, se elige al iniciar; si no, directo al menú.
        from .escenas import EscenaMenu
        if len(self.registro.nombres()) > 1:
            from .escenas import EscenaSeleccionJuego
            self.escena = EscenaSeleccionJuego(self)
        else:
            self.escena = EscenaMenu(self)

    def usar_juego(self, id_juego: str) -> None:
        """Cambia el juego activo y recarga su colección y sus mazos."""
        self.contexto = ContextoJuego(self.registro.obtener(id_juego))
        self.definicion = self.contexto.definicion
        self.coleccion = self.contexto.coleccion
        self.gestor_mazos = self.contexto.gestor_mazos
        pygame.display.set_caption(f"Motor TCG — {self.definicion.nombre}")

    def cambiar(self, escena) -> None:
        self.escena = escena

    def ejecutar(self) -> None:
        while not self.terminar:
            for evento in pygame.event.get():
                if evento.type == pygame.QUIT:
                    self.terminar = True
                else:
                    self.escena.manejar(evento)
            self.escena.dibujar(self.pantalla)
            pygame.display.flip()
            self.reloj.tick(60)
        pygame.quit()


def main() -> None:
    Aplicacion().ejecutar()


if __name__ == "__main__":
    main()
