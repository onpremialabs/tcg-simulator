"""Aplicación pygame: ventana, bucle principal y estado compartido."""

from __future__ import annotations

import pygame

from ..arbol_habilidades import Perfil
from ..coleccion import Coleccion
from ..mazos import GestorMazos
from . import dibujo


class Aplicacion:
    def __init__(self, ruta_perfil: str = "perfil.json"):
        pygame.init()
        pygame.display.set_caption("Criatures TCG — Mitos del Sur")
        try:
            # Redimensionable y con escalado: se adapta a pantallas pequeñas
            # conservando la resolución lógica (el input no cambia).
            self.pantalla = pygame.display.set_mode(
                (dibujo.ANCHO, dibujo.ALTO), pygame.RESIZABLE | pygame.SCALED)
        except pygame.error:
            self.pantalla = pygame.display.set_mode((dibujo.ANCHO, dibujo.ALTO))
        self.reloj = pygame.time.Clock()
        self.terminar = False

        self.ruta_perfil = ruta_perfil
        self.perfil = Perfil.cargar(ruta_perfil)
        self.coleccion = Coleccion()
        self.gestor_mazos = GestorMazos()

        from .escenas import EscenaMenu
        self.escena = EscenaMenu(self)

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
