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
    compacta = rect.w < 68  # cartas chicas de las franjas y los slots de zona
    alto_banda = 15 if compacta else 24
    tam_nombre = 13 if compacta else 17
    radio = 8 if compacta else 12
    tam_stats = 14 if compacta else 20

    color_tipo = COLOR_TIPO.get(carta.tipo, PANEL_CLARO)
    pygame.draw.rect(pantalla, (225, 220, 205), rect, border_radius=6)
    banda = pygame.Rect(rect.x, rect.y, rect.w, alto_banda)
    pygame.draw.rect(pantalla, color_tipo, banda, border_top_left_radius=6, border_top_right_radius=6)

    # El nombre se recorta por ancho real en píxeles, no por caracteres.
    nombre = carta.nombre
    while nombre and fuente(tam_nombre).size(nombre)[0] > rect.w - 6:
        nombre = nombre[:-1]
    texto(pantalla, nombre, rect.centerx, rect.y + alto_banda // 2, tam_nombre,
          (255, 255, 255), centrado=True)

    base_stats = radio * 2 + 6
    arte = pygame.Rect(rect.x + 4, rect.y + alto_banda + 3,
                       rect.w - 8, rect.h - alto_banda - 6 - base_stats)
    imagen = cargar_imagen(carta.imagen, (arte.w, arte.h)) if carta.imagen and arte.h > 8 else None
    if imagen is not None:
        pantalla.blit(imagen, arte)
        pygame.draw.rect(pantalla, BORDE, arte, 1)
    elif arte.h > 8:
        pygame.draw.rect(pantalla, tuple(max(0, c - 60) for c in color_tipo), arte, border_radius=4)
        inicial = carta.nombre[0].upper()
        texto(pantalla, inicial, arte.centerx, arte.centery, 24 if compacta else 44,
              (235, 230, 215), centrado=True)

    # Coste (círculo dorado) y fuerza (círculo rojo) en la base.
    pygame.draw.circle(pantalla, COLOR_TIPO[TIPO_ORO],
                       (rect.x + radio + 3, rect.bottom - radio - 4), radio)
    texto(pantalla, str(carta.coste), rect.x + radio + 3, rect.bottom - radio - 4,
          tam_stats, (30, 25, 5), centrado=True)
    if isinstance(carta, Aliado):
        fuerza = fuerza_mostrada if fuerza_mostrada is not None else carta.fuerza_base_total
        pygame.draw.circle(pantalla, PELIGRO, (rect.right - radio - 3, rect.bottom - radio - 4), radio)
        texto(pantalla, str(fuerza), rect.right - radio - 3, rect.bottom - radio - 4,
              tam_stats, (255, 255, 255), centrado=True)

    if atenuada:
        velo = pygame.Surface((rect.w, rect.h), pygame.SRCALPHA)
        velo.fill((10, 10, 20, 140))
        pantalla.blit(velo, rect)

    borde_color = ACENTO if seleccionada else (60, 60, 60)
    pygame.draw.rect(pantalla, borde_color, rect, 3 if seleccionada else 1, border_radius=8)


def dibujar_dorso(pantalla, rect: pygame.Rect, cantidad: int) -> None:
    """Pila de cartas boca abajo (el Mazo Castillo) con su conteo."""
    pygame.draw.rect(pantalla, (36, 32, 56), rect, border_radius=5)
    pygame.draw.rect(pantalla, ACENTO, rect, 2, border_radius=5)
    pygame.draw.polygon(pantalla, (54, 48, 84),
                        [(rect.centerx, rect.y + 5), (rect.right - 5, rect.centery),
                         (rect.centerx, rect.bottom - 5), (rect.x + 5, rect.centery)])
    texto(pantalla, str(cantidad), rect.centerx, rect.centery, 26, ACENTO, centrado=True)


def dibujar_pila_oro(pantalla, rect: pygame.Rect, cantidad: int, agotado: bool = False) -> None:
    """Moneda con el conteo de Oros (Reserva brillante, Oro Pagado apagado)."""
    color = (108, 92, 38) if agotado else COLOR_TIPO[TIPO_ORO]
    centro = rect.center
    radio = min(rect.w, rect.h) // 2 - 2
    pygame.draw.circle(pantalla, color, centro, radio)
    pygame.draw.circle(pantalla, (60, 50, 15), centro, radio, 2)
    texto(pantalla, str(cantidad), centro[0], centro[1], 24, (25, 20, 5), centrado=True)


def _envolver_texto(cadena: str, tamano: int, ancho: int) -> list[str]:
    palabras, lineas, actual = cadena.split(), [], ""
    for palabra in palabras:
        candidata = (actual + " " + palabra).strip()
        if fuente(tamano).size(candidata)[0] > ancho and actual:
            lineas.append(actual)
            actual = palabra
        else:
            actual = candidata
    if actual:
        lineas.append(actual)
    return lineas


def dibujar_carta_grande(pantalla, carta, pos_cursor: tuple[int, int],
                         fuerza: int | None = None, solo_imagen: bool = False) -> None:
    """Panel de inspección: la carta ampliada con su arte y el texto completo.

    Se ubica al lado del cursor y se reposiciona para no salirse de pantalla.
    """
    ancho_panel, alto_panel = 300, 430
    x = pos_cursor[0] + 24 if pos_cursor[0] < ANCHO // 2 else pos_cursor[0] - ancho_panel - 24
    y = min(max(8, pos_cursor[1] - alto_panel // 2), ALTO - alto_panel - 8)
    rect = pygame.Rect(max(8, x), y, ancho_panel, alto_panel)

    pygame.draw.rect(pantalla, (232, 227, 212), rect, border_radius=10)
    color_tipo = COLOR_TIPO.get(carta.tipo, PANEL_CLARO)

    if solo_imagen:
        imagen = None
        if carta.imagen and Path(carta.imagen).exists():
            try:
                original = pygame.image.load(str(carta.imagen))
                ancho_disp = rect.w - 24
                alto_disp = rect.h - 24
                w, h = original.get_size()
                factor = min(1, ancho_disp / w, alto_disp / h)
                if factor < 1:
                    imagen = pygame.transform.smoothscale(original, (int(w * factor), int(h * factor)))
                else:
                    imagen = original
            except pygame.error:
                imagen = None

        if imagen is not None:
            imagen_rect = imagen.get_rect(center=rect.center)
            pantalla.blit(imagen, imagen_rect)
        else:
            pygame.draw.rect(pantalla, tuple(max(0, c - 60) for c in color_tipo),
                             pygame.Rect(rect.x + 12, rect.y + 12, rect.w - 24, rect.h - 24),
                             border_radius=6)
            texto(pantalla, carta.nombre[0].upper(), rect.centerx, rect.centery,
                  84, (235, 230, 215), centrado=True)

        pygame.draw.rect(pantalla, (60, 60, 60), rect, 2, border_radius=10)
        return

    banda = pygame.Rect(rect.x, rect.y, rect.w, 36)
    pygame.draw.rect(pantalla, color_tipo, banda,
                     border_top_left_radius=10, border_top_right_radius=10)
    texto(pantalla, carta.nombre, rect.centerx, rect.y + 18, 26, (255, 255, 255), centrado=True)

    arte = pygame.Rect(rect.x + 12, rect.y + 44, rect.w - 24, 200)
    imagen = cargar_imagen(carta.imagen, (arte.w, arte.h)) if carta.imagen else None
    if imagen is not None:
        pantalla.blit(imagen, arte)
        pygame.draw.rect(pantalla, BORDE, arte, 1)
    else:
        pygame.draw.rect(pantalla, tuple(max(0, c - 60) for c in color_tipo), arte, border_radius=6)
        texto(pantalla, carta.nombre[0].upper(), arte.centerx, arte.centery, 84,
              (235, 230, 215), centrado=True)

    # Línea de tipo, raza, coste y fuerza.
    raza = getattr(carta, "raza", None)
    subtitulo = carta.tipo + (f" · {raza}" if raza else "")
    texto(pantalla, subtitulo, rect.x + 14, arte.bottom + 10, 22, (70, 65, 50))
    pygame.draw.circle(pantalla, COLOR_TIPO[TIPO_ORO], (rect.right - 66, arte.bottom + 20), 15)
    texto(pantalla, str(carta.coste), rect.right - 66, arte.bottom + 20, 24,
          (30, 25, 5), centrado=True)
    if fuerza is not None or isinstance(carta, Aliado):
        valor = fuerza if fuerza is not None else carta.fuerza_base_total
        pygame.draw.circle(pantalla, PELIGRO, (rect.right - 28, arte.bottom + 20), 15)
        texto(pantalla, str(valor), rect.right - 28, arte.bottom + 20, 24,
              (255, 255, 255), centrado=True)

    # Texto completo de la carta.
    y_texto = arte.bottom + 42
    for linea in _envolver_texto(carta.descripcion or "Sin habilidad.", 20, rect.w - 28)[:7]:
        texto(pantalla, linea, rect.x + 14, y_texto, 20, (55, 50, 40))
        y_texto += 21
    pygame.draw.rect(pantalla, (60, 60, 60), rect, 2, border_radius=10)
