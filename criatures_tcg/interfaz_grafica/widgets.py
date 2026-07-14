"""Widgets simples para pygame: botones y campos de texto."""

from __future__ import annotations

import pygame

from . import dibujo


class Boton:
    def __init__(self, rect: pygame.Rect, etiqueta: str, tamano: int = 22,
                 color=dibujo.PANEL_CLARO, habilitado: bool = True):
        self.rect = pygame.Rect(rect)
        self.etiqueta = etiqueta
        self.tamano = tamano
        self.color = color
        self.habilitado = habilitado

    def dibujar(self, pantalla) -> None:
        color = self.color if self.habilitado else dibujo.PANEL
        pygame.draw.rect(pantalla, color, self.rect, border_radius=6)
        pygame.draw.rect(pantalla, dibujo.BORDE, self.rect, 1, border_radius=6)
        color_texto = dibujo.TEXTO if self.habilitado else dibujo.TEXTO_SUAVE
        dibujo.texto(pantalla, self.etiqueta, self.rect.centerx, self.rect.centery,
                     self.tamano, color_texto, centrado=True)

    def pulsado(self, evento) -> bool:
        return (self.habilitado
                and evento.type == pygame.MOUSEBUTTONDOWN
                and evento.button == 1
                and self.rect.collidepoint(evento.pos))


class CampoTexto:
    def __init__(self, rect: pygame.Rect, marcador: str = "", maximo: int = 24):
        self.rect = pygame.Rect(rect)
        self.marcador = marcador
        self.maximo = maximo
        self.texto = ""
        self.activo = False

    def manejar(self, evento) -> None:
        if evento.type == pygame.MOUSEBUTTONDOWN and evento.button == 1:
            self.activo = self.rect.collidepoint(evento.pos)
        elif self.activo and evento.type == pygame.KEYDOWN:
            if evento.key == pygame.K_BACKSPACE:
                self.texto = self.texto[:-1]
            elif evento.key not in (pygame.K_RETURN, pygame.K_TAB, pygame.K_ESCAPE):
                if evento.unicode and evento.unicode.isprintable() and len(self.texto) < self.maximo:
                    self.texto += evento.unicode

    def dibujar(self, pantalla) -> None:
        pygame.draw.rect(pantalla, dibujo.PANEL_CLARO, self.rect, border_radius=6)
        borde = dibujo.ACENTO if self.activo else dibujo.BORDE
        pygame.draw.rect(pantalla, borde, self.rect, 2, border_radius=6)
        contenido = self.texto if self.texto else self.marcador
        color = dibujo.TEXTO if self.texto else dibujo.TEXTO_SUAVE
        dibujo.texto(pantalla, contenido + ("|" if self.activo else ""),
                     self.rect.x + 10, self.rect.centery - 9, 24, color)


class Selector:
    """Selector cíclico de opciones con flechas < >."""

    def __init__(self, rect: pygame.Rect, opciones: list[str], indice: int = 0):
        self.rect = pygame.Rect(rect)
        self.opciones = opciones
        self.indice = indice
        alto = self.rect.h
        self.boton_prev = Boton(pygame.Rect(self.rect.x, self.rect.y, alto, alto), "<")
        self.boton_sig = Boton(pygame.Rect(self.rect.right - alto, self.rect.y, alto, alto), ">")

    @property
    def valor(self) -> str:
        return self.opciones[self.indice] if self.opciones else ""

    def manejar(self, evento) -> bool:
        if not self.opciones:
            return False
        if self.boton_prev.pulsado(evento):
            self.indice = (self.indice - 1) % len(self.opciones)
            return True
        if self.boton_sig.pulsado(evento):
            self.indice = (self.indice + 1) % len(self.opciones)
            return True
        return False

    def dibujar(self, pantalla) -> None:
        pygame.draw.rect(pantalla, dibujo.PANEL, self.rect, border_radius=6)
        self.boton_prev.dibujar(pantalla)
        self.boton_sig.dibujar(pantalla)
        dibujo.texto(pantalla, self.valor, self.rect.centerx, self.rect.centery,
                     22, dibujo.TEXTO, centrado=True)
