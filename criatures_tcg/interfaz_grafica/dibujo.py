"""Utilidades de dibujo: colores, fuentes, y el render de una carta."""

from __future__ import annotations

from pathlib import Path

import pygame

from ..cartas import Aliado, TIPO_ALIADO, TIPO_ARMA, TIPO_ORO, TIPO_TALISMAN

ANCHO, ALTO = 1100, 680

FONDO = (22, 27, 38)
PANEL = (33, 40, 56)
PANEL_CLARO = (46, 55, 75)
BORDE = (90, 100, 125)
TEXTO = (230, 232, 238)
TEXTO_SUAVE = (160, 168, 185)
ACENTO = (240, 196, 60)
PELIGRO = (210, 80, 70)
EXITO = (90, 190, 110)

COLOR_TIPO = {
    TIPO_ALIADO: (46, 118, 76),
    TIPO_TALISMAN: (110, 72, 152),
    TIPO_ARMA: (152, 94, 44),
    TIPO_ORO: (168, 138, 34),
}

_fuentes: dict = {}
_imagenes: dict = {}


def fuente(tamano: int) -> pygame.font.Font:
    if tamano not in _fuentes:
        _fuentes[tamano] = pygame.font.Font(None, tamano)
    return _fuentes[tamano]


def texto(pantalla, cadena: str, x: int, y: int, tamano: int = 22,
          color=TEXTO, centrado: bool = False) -> pygame.Rect:
    superficie = fuente(tamano).render(cadena, True, color)
    rect = superficie.get_rect()
    if centrado:
        rect.center = (x, y)
    else:
        rect.topleft = (x, y)
    pantalla.blit(superficie, rect)
    return rect


def cargar_imagen(ruta: str, tamano: tuple[int, int]) -> pygame.Surface | None:
    clave = (ruta, tamano)
    if clave in _imagenes:
        return _imagenes[clave]
    superficie = None
    if ruta and Path(ruta).exists():
        try:
            original = pygame.image.load(str(ruta))
            superficie = pygame.transform.smoothscale(original, tamano)
        except pygame.error:
            superficie = None
    _imagenes[clave] = superficie
    return superficie


def dibujar_carta(pantalla, carta, rect: pygame.Rect, seleccionada: bool = False,
                  atenuada: bool = False, fuerza_mostrada: int | None = None) -> None:
    color_tipo = COLOR_TIPO.get(carta.tipo, PANEL_CLARO)
    pygame.draw.rect(pantalla, (225, 220, 205), rect, border_radius=8)
    banda = pygame.Rect(rect.x, rect.y, rect.w, 24)
    pygame.draw.rect(pantalla, color_tipo, banda, border_top_left_radius=8, border_top_right_radius=8)

    nombre = carta.nombre if len(carta.nombre) <= 16 else carta.nombre[:15] + "..."
    texto(pantalla, nombre, rect.centerx, rect.y + 12, 17, (255, 255, 255), centrado=True)

    arte = pygame.Rect(rect.x + 6, rect.y + 28, rect.w - 12, rect.h - 62)
    imagen = cargar_imagen(carta.imagen, (arte.w, arte.h)) if carta.imagen else None
    if imagen is not None:
        pantalla.blit(imagen, arte)
        pygame.draw.rect(pantalla, BORDE, arte, 1)
    else:
        pygame.draw.rect(pantalla, tuple(max(0, c - 60) for c in color_tipo), arte, border_radius=4)
        inicial = carta.nombre[0].upper()
        texto(pantalla, inicial, arte.centerx, arte.centery, 44, (235, 230, 215), centrado=True)

    # Coste (círculo dorado) y fuerza (círculo rojo) en la base.
    pygame.draw.circle(pantalla, COLOR_TIPO[TIPO_ORO], (rect.x + 15, rect.bottom - 16), 12)
    texto(pantalla, str(carta.coste), rect.x + 15, rect.bottom - 16, 20, (30, 25, 5), centrado=True)
    if isinstance(carta, Aliado):
        fuerza = fuerza_mostrada if fuerza_mostrada is not None else carta.fuerza_base_total
        pygame.draw.circle(pantalla, PELIGRO, (rect.right - 15, rect.bottom - 16), 12)
        texto(pantalla, str(fuerza), rect.right - 15, rect.bottom - 16, 20, (255, 255, 255), centrado=True)

    if atenuada:
        velo = pygame.Surface((rect.w, rect.h), pygame.SRCALPHA)
        velo.fill((10, 10, 20, 140))
        pantalla.blit(velo, rect)

    borde_color = ACENTO if seleccionada else (60, 60, 60)
    pygame.draw.rect(pantalla, borde_color, rect, 3 if seleccionada else 1, border_radius=8)
