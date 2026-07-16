"""Escenas de la interfaz: menú, mazos, nueva carta y árbol de habilidades."""

from __future__ import annotations

import pygame

from ..arbol_habilidades import ARBOL
from ..coleccion import PRESETS_HABILIDAD
from .. import mazos as mod_mazos
from . import dibujo
from .widgets import Boton, CampoTexto, Selector


class Escena:
    def __init__(self, app):
        self.app = app

    def manejar(self, evento) -> None: ...
    def dibujar(self, pantalla) -> None: ...


# --- Menú principal -----------------------------------------------------------

class EscenaMenu(Escena):
    def __init__(self, app):
        super().__init__(app)
        cx = dibujo.ANCHO // 2
        nombres = app.gestor_mazos.nombres()
        self.selector_mazo = Selector(pygame.Rect(cx - 200, 250, 400, 44), nombres)
        self.botones = {
            "jugar": Boton(pygame.Rect(cx - 150, 315, 300, 46), "Jugar contra la IA", 26,
                            color=(40, 90, 60), habilitado=bool(nombres)),
            "duelo": Boton(pygame.Rect(cx - 150, 371, 300, 46), "Duelo local (2 jugadores)", 24,
                           habilitado=bool(nombres)),
            "mazos": Boton(pygame.Rect(cx - 150, 427, 300, 46), "Construir mazos", 26),
            "carta": Boton(pygame.Rect(cx - 150, 483, 300, 46), "Crear carta (PNG)", 26),
            "arbol": Boton(pygame.Rect(cx - 150, 539, 300, 46), "Árbol de habilidades", 26),
            "salir": Boton(pygame.Rect(cx - 150, 595, 300, 42), "Salir", 24),
        }
        self.mensaje = "Crea un mazo primero para poder jugar."

    def manejar(self, evento) -> None:
        self.selector_mazo.manejar(evento)
        if self.botones["jugar"].pulsado(evento):
            from .tablero import EscenaPartida
            self.app.cambiar(EscenaPartida(self.app, self.selector_mazo.valor))
        elif self.botones["duelo"].pulsado(evento):
            self.app.cambiar(EscenaDuelo(self.app))
        elif self.botones["mazos"].pulsado(evento):
            self.app.cambiar(EscenaMazos(self.app))
        elif self.botones["carta"].pulsado(evento):
            self.app.cambiar(EscenaNuevaCarta(self.app))
        elif self.botones["arbol"].pulsado(evento):
            self.app.cambiar(EscenaArbol(self.app))
        elif self.botones["salir"].pulsado(evento):
            self.app.terminar = True

    def dibujar(self, pantalla) -> None:
        pantalla.fill(dibujo.FONDO)
        cx = dibujo.ANCHO // 2
        dibujo.texto(pantalla, "CRIATURES TCG", cx, 110, 72, dibujo.ACENTO, centrado=True)
        dibujo.texto(pantalla, "Mitos del Sur — cartas y leyendas de Chile",
                     cx, 160, 28, dibujo.TEXTO_SUAVE, centrado=True)
        perfil = self.app.perfil
        dibujo.texto(pantalla,
                     f"Puntos: {perfil.puntos}   Victorias: {perfil.victorias}   Derrotas: {perfil.derrotas}",
                     cx, 200, 24, dibujo.TEXTO, centrado=True)
        dibujo.texto(pantalla, "Mazo:", cx - 260, 272, 24, dibujo.TEXTO_SUAVE)
        self.selector_mazo.dibujar(pantalla)
        if not self.selector_mazo.opciones:
            dibujo.texto(pantalla, self.mensaje, cx, 350, 22, dibujo.PELIGRO, centrado=True)
        for boton in self.botones.values():
            boton.dibujar(pantalla)


# --- Duelo local de dos jugadores -------------------------------------------------

class EscenaDuelo(Escena):
    """Cada jugador elige su mazo antes de empezar el duelo en el mismo equipo."""

    def __init__(self, app):
        super().__init__(app)
        cx = dibujo.ANCHO // 2
        nombres = app.gestor_mazos.nombres()
        self.selector_j1 = Selector(pygame.Rect(cx - 200, 250, 400, 44), list(nombres))
        self.selector_j2 = Selector(pygame.Rect(cx - 200, 350, 400, 44), list(nombres))
        self.boton_jugar = Boton(pygame.Rect(cx - 150, 440, 300, 50), "¡A jugar!", 28,
                                 color=(40, 90, 60), habilitado=bool(nombres))
        self.boton_volver = Boton(pygame.Rect(cx - 150, 510, 300, 44), "Volver", 24)
        self.mensaje = "Crea un mazo primero para poder jugar."

    def manejar(self, evento) -> None:
        self.selector_j1.manejar(evento)
        self.selector_j2.manejar(evento)
        if self.boton_jugar.pulsado(evento):
            from .tablero import EscenaPartida
            self.app.cambiar(EscenaPartida(
                self.app, self.selector_j1.valor,
                nombre_mazo_rival=self.selector_j2.valor, dos_jugadores=True))
        elif self.boton_volver.pulsado(evento):
            self.app.cambiar(EscenaMenu(self.app))

    def dibujar(self, pantalla) -> None:
        pantalla.fill(dibujo.FONDO)
        cx = dibujo.ANCHO // 2
        dibujo.texto(pantalla, "Duelo local", cx, 110, 52, dibujo.ACENTO, centrado=True)
        dibujo.texto(pantalla, "Dos jugadores en el mismo equipo. Entre turnos, una "
                               "pantalla de traspaso protege las manos.",
                     cx, 165, 22, dibujo.TEXTO_SUAVE, centrado=True)
        dibujo.texto(pantalla, "Mazo del Jugador 1:", cx - 200, 225, 22, dibujo.TEXTO_SUAVE)
        self.selector_j1.dibujar(pantalla)
        dibujo.texto(pantalla, "Mazo del Jugador 2:", cx - 200, 325, 22, dibujo.TEXTO_SUAVE)
        self.selector_j2.dibujar(pantalla)
        self.boton_jugar.dibujar(pantalla)
        self.boton_volver.dibujar(pantalla)
        if not self.selector_j1.opciones:
            dibujo.texto(pantalla, self.mensaje, cx, 420, 22, dibujo.PELIGRO, centrado=True)


# --- Constructor de mazos ------------------------------------------------------

class EscenaMazos(Escena):
    """Izquierda: colección (clic para añadir). Derecha: mazo (clic para quitar)."""

    ALTO_FILA = 26

    def __init__(self, app):
        super().__init__(app)
        self.selector = Selector(pygame.Rect(230, 12, 380, 40), app.gestor_mazos.nombres())
        self.campo_nuevo = CampoTexto(pygame.Rect(640, 12, 220, 40), "nombre del mazo...")
        self.boton_nuevo = Boton(pygame.Rect(870, 12, 100, 40), "Crear")
        self.boton_volver = Boton(pygame.Rect(980, 12, 105, 40), "Volver")
        self.boton_agregar = Boton(pygame.Rect(640, 60, 300, 40), "Añadir seleccionadas", 20)
        self.mensaje = "Clic normal añade. Ctrl+clic selecciona para añadir en bloque."
        self.desplazamiento = 0
        self.filas_coleccion: list[tuple[pygame.Rect, str]] = []
        self.filas_mazo: list[tuple[pygame.Rect, str]] = []
        self.seleccion_coleccion: set[str] = set()
        self.vista = "lista"
        self.dragging_name: str | None = None
        self.dragging_pos: tuple[int, int] = (0, 0)
        self.staged_counts: dict[str, int] = {}

    @property
    def mazo_actual(self) -> str:
        return self.selector.valor

    def manejar(self, evento) -> None:
        self.selector.manejar(evento)
        self.campo_nuevo.manejar(evento)
        gestor, coleccion = self.app.gestor_mazos, self.app.coleccion
        if evento.type == pygame.MOUSEWHEEL:
            self.desplazamiento = max(0, self.desplazamiento - evento.y * 3)
        if self.boton_volver.pulsado(evento):
            self.app.cambiar(EscenaMenu(self.app))
            return
        if self.boton_nuevo.pulsado(evento):
            exito, mensaje = self.app.gestor_mazos.crear(self.campo_nuevo.texto)
            self.mensaje = mensaje
            if exito:
                self.selector.opciones = self.app.gestor_mazos.nombres()
                self.selector.indice = len(self.selector.opciones) - 1
                self.campo_nuevo.texto = ""
            return
        if self.boton_agregar.pulsado(evento):
            # determine target mazo with fallback: selected, single existing, or create from campo
            target = self.mazo_actual
            if not target:
                nombres = gestor.nombres()
                if len(nombres) == 1:
                    target = nombres[0]
                elif self.campo_nuevo.texto.strip():
                    exito, mensaje = gestor.crear(self.campo_nuevo.texto)
                    if not exito:
                        self.mensaje = mensaje
                        return
                    target = self.campo_nuevo.texto.strip()
                else:
                    self.mensaje = "Selecciona o crea un mazo para aplicar las cartas seleccionadas."
                    return

            # apply staged counts first
            mensajes: list[str] = []
            for nombre, cantidad in list(self.staged_counts.items()):
                for _ in range(cantidad):
                    exito, msg = gestor.agregar_carta(target, nombre, coleccion)
                    if not exito:
                        mensajes.append(msg)
            # apply single selection adds
            for nombre in sorted(self.seleccion_coleccion):
                exito, msg = gestor.agregar_carta(target, nombre, coleccion)
                if not exito:
                    mensajes.append(msg)

            if mensajes:
                self.mensaje = mensajes[-1]
            else:
                self.mensaje = f"Añadidas cartas a '{target}'."
            self.seleccion_coleccion.clear()
            self.staged_counts.clear()
            # refresh selector options if we created a mazo
            self.selector.opciones = gestor.nombres()
            return
        if evento.type == pygame.MOUSEBUTTONDOWN and evento.button == 1:
            # check collection rows (including +/- buttons)
            for entry in self.filas_coleccion:
                # entry is (rect, nombre, rect_plus, rect_minus) or legacy (rect,nombre)
                if len(entry) == 4:
                    rect, nombre, rect_plus, rect_minus = entry
                else:
                    rect, nombre = entry
                    rect_plus = rect_minus = pygame.Rect(0, 0, 0, 0)
                if rect_plus.collidepoint(evento.pos):
                    # add to selected mazo if present, otherwise stage
                    if self.mazo_actual:
                        exito, msg = self.app.gestor_mazos.agregar_carta(self.mazo_actual, nombre, self.app.coleccion)
                        self.mensaje = msg
                    else:
                        # stage increment respecting limit
                        current = self.staged_counts.get(nombre, 0)
                        tope = mod_mazos.limite_copias(nombre, self.app.coleccion) or 999
                        if current + 1 > tope:
                            self.mensaje = f"Máximo {tope} copias permitidas (staged)."
                        else:
                            self.staged_counts[nombre] = current + 1
                            self.mensaje = f"Staged +1 {nombre} (total staged {self.staged_counts[nombre]})."
                    return
                if rect_minus.collidepoint(evento.pos):
                    if self.mazo_actual:
                        exito, msg = self.app.gestor_mazos.quitar_carta(self.mazo_actual, nombre)
                        self.mensaje = msg
                    else:
                        current = self.staged_counts.get(nombre, 0)
                        if current <= 0:
                            self.mensaje = "No hay copias staged de esa carta."
                        else:
                            if current == 1:
                                del self.staged_counts[nombre]
                            else:
                                self.staged_counts[nombre] = current - 1
                            self.mensaje = f"Staged -1 {nombre} (total staged {self.staged_counts.get(nombre,0)})."
                    return
                if rect.collidepoint(evento.pos):
                    # start dragging or toggle selection
                    mods = pygame.key.get_mods()
                    if mods & pygame.KMOD_CTRL:
                        if nombre in self.seleccion_coleccion:
                            self.seleccion_coleccion.remove(nombre)
                        else:
                            self.seleccion_coleccion.add(nombre)
                        self.mensaje = f"{len(self.seleccion_coleccion)} cartas seleccionadas."
                        return
                    # normal click -> add single copy (to mazo or staged) and start drag feedback
                    if self.mazo_actual:
                        exito, msg = self.app.gestor_mazos.agregar_carta(self.mazo_actual, nombre, self.app.coleccion)
                        self.mensaje = msg
                    else:
                        current = self.staged_counts.get(nombre, 0)
                        tope = mod_mazos.limite_copias(nombre, self.app.coleccion) or 999
                        if current + 1 > tope:
                            self.mensaje = f"Máximo {tope} copias permitidas (staged)."
                        else:
                            self.staged_counts[nombre] = current + 1
                            self.mensaje = f"Staged +1 {nombre} (total staged {self.staged_counts[nombre]})."
                    self.dragging_name = nombre
                    self.dragging_pos = evento.pos
                    return
            for rect, nombre in self.filas_mazo:
                if rect.collidepoint(evento.pos):
                    _, self.mensaje = self.app.gestor_mazos.quitar_carta(self.mazo_actual, nombre)
                    return
        if evento.type == pygame.MOUSEMOTION:
            if self.dragging_name:
                self.dragging_pos = evento.pos
        if evento.type == pygame.MOUSEBUTTONUP and evento.button == 1:
            if self.dragging_name:
                # if released over right half (mazo area) add the card
                if evento.pos[0] > 540:
                    # drop into mazo area -- try to add to selected or fallback
                    target = self.mazo_actual
                    if not target:
                        nombres = gestor.nombres()
                        if len(nombres) == 1:
                            target = nombres[0]
                        elif self.campo_nuevo.texto.strip():
                            exito, mensaje = gestor.crear(self.campo_nuevo.texto)
                            if not exito:
                                self.mensaje = mensaje
                                self.dragging_name = None
                                return
                            target = self.campo_nuevo.texto.strip()
                        else:
                            # stage the drag instead
                            current = self.staged_counts.get(self.dragging_name, 0)
                            tope = mod_mazos.limite_copias(self.dragging_name, coleccion) or 999
                            if current + 1 > tope:
                                self.mensaje = f"Máximo {tope} copias permitidas (staged)."
                            else:
                                self.staged_counts[self.dragging_name] = current + 1
                                self.mensaje = f"Staged +1 {self.dragging_name} (total staged {self.staged_counts[self.dragging_name]})."
                            self.dragging_name = None
                            return
                    exito, msg = gestor.agregar_carta(target, self.dragging_name, coleccion)
                    self.mensaje = msg
                self.dragging_name = None
                return

    def _fila(self, pantalla, x, y, ancho, principal: str, detalle: str, color_fondo) -> pygame.Rect:
        rect = pygame.Rect(x, y, ancho, self.ALTO_FILA - 2)
        pygame.draw.rect(pantalla, color_fondo, rect, border_radius=4)
        dibujo.texto(pantalla, principal, x + 8, y + 4, 21)
        dibujo.texto(pantalla, detalle, x + ancho - 8 - dibujo.fuente(21).size(detalle)[0], y + 4,
                     21, dibujo.TEXTO_SUAVE)
        return rect

    def dibujar(self, pantalla) -> None:
        pantalla.fill(dibujo.FONDO)
        dibujo.texto(pantalla, "Mazos", 20, 22, 34, dibujo.ACENTO)
        self.selector.dibujar(pantalla)
        self.campo_nuevo.dibujar(pantalla)
        self.boton_nuevo.dibujar(pantalla)
        self.boton_agregar.habilitado = bool(self.mazo_actual and self.seleccion_coleccion)
        self.boton_agregar.dibujar(pantalla)
        self.boton_volver.dibujar(pantalla)

        gestor, coleccion = self.app.gestor_mazos, self.app.coleccion
        conteo = gestor.mazos.get(self.mazo_actual, {})

        # Colección (mitad izquierda, con scroll). Solo cartas importadas desde cartas/.
        dibujo.texto(pantalla, "Colección importada (clic para añadir)", 20, 64, 24, dibujo.TEXTO_SUAVE)
        self.filas_coleccion = []
        nombres = sorted(coleccion.importadas)
        y = 96
        visibles = nombres[self.desplazamiento:self.desplazamiento + 20]
        for nombre in visibles:
            carta = coleccion.crear_carta(nombre)
            detalle = f"coste {carta.coste}"
            if hasattr(carta, "fuerza"):
                detalle += f" · F{carta.fuerza}"
            rect = pygame.Rect(20, y, 500, self.ALTO_FILA - 2)
            seleccionado = nombre in self.seleccion_coleccion
            fondo = (80, 115, 90) if seleccionado else dibujo.PANEL
            pygame.draw.rect(pantalla, fondo, rect, border_radius=4)

            texto_x = rect.x + 8
            if carta.imagen:
                miniatura = dibujo.cargar_imagen(carta.imagen, (20, 20))
                if miniatura is not None:
                    pantalla.blit(miniatura, (rect.x + 6, rect.y + 3))
                    texto_x += 26
                else:
                    pygame.draw.rect(pantalla, dibujo.BORDE,
                                     pygame.Rect(rect.x + 6, rect.y + 3, 20, 20), 1)
            else:
                pygame.draw.rect(pantalla, dibujo.BORDE,
                                 pygame.Rect(rect.x + 6, rect.y + 3, 20, 20), 1)
            # contador de copias en el mazo actual + staged
            copias = conteo.get(nombre, 0)
            staged = self.staged_counts.get(nombre, 0)
            tope = mod_mazos.limite_copias(nombre, coleccion)
            tope_str = str(tope) if tope is not None else "∞"
            if copias > 0 or staged > 0:
                if staged > 0:
                    contador = f"[{copias}+{staged}/{tope_str}]"
                else:
                    contador = f"[{copias}/{tope_str}]"
            else:
                contador = ""
            if seleccionado:
                dibujo.texto(pantalla, "✓", rect.x + rect.w - 24, rect.y + 4, 22, dibujo.EXITO)

            # dibujar textos
            dibujo.texto(pantalla, f"{nombre} [{carta.tipo}]", texto_x, y + 4, 21)
            dibujo.texto(pantalla, detalle,
                         rect.x + rect.w - 8 - dibujo.fuente(21).size(detalle)[0] - 80,
                         y + 4, 21, dibujo.TEXTO_SUAVE)
            # indicador de copias
            if contador:
                dibujo.texto(pantalla, contador, rect.x + rect.w - 68, y + 4, 20, dibujo.EXITO)

            # botones + / -
            rect_plus = pygame.Rect(rect.right - 36, rect.y + 4, 28, rect.h - 8)
            rect_minus = pygame.Rect(rect.right - 68, rect.y + 4, 28, rect.h - 8)
            pygame.draw.rect(pantalla, dibujo.PANEL_CLARO, rect_minus, border_radius=4)
            pygame.draw.rect(pantalla, dibujo.PANEL_CLARO, rect_plus, border_radius=4)
            dibujo.texto(pantalla, "-", rect_minus.centerx, rect_minus.centery, 20)
            dibujo.texto(pantalla, "+", rect_plus.centerx, rect_plus.centery, 20)

            self.filas_coleccion.append((rect, nombre, rect_plus, rect_minus))
            y += self.ALTO_FILA
        if self.desplazamiento > 0:
            dibujo.texto(pantalla, "(rueda del ratón para subir)", 20, 78, 18, dibujo.TEXTO_SUAVE)
        if self.desplazamiento + 20 < len(nombres):
            dibujo.texto(pantalla, "(rueda del ratón: más cartas)", 20, y + 4, 18, dibujo.TEXTO_SUAVE)

        # Mazo actual (mitad derecha)
        total = sum(conteo.values()) + sum(self.staged_counts.values())
        valido, motivo = mod_mazos.validar(conteo, coleccion)
        color_total = dibujo.EXITO if valido else dibujo.PELIGRO
        dibujo.texto(pantalla, f"{self.mazo_actual}: {total}/{mod_mazos.TAMANO_MAZO} cartas",
                     560, 64, 24, color_total)
        self.filas_mazo = []
        y = 96
        for nombre, copias in sorted(conteo.items()):
            rect = self._fila(pantalla, 560, y, 500, f"{copias} × {nombre}", "quitar  x", dibujo.PANEL_CLARO)
            self.filas_mazo.append((rect, nombre))
            y += self.ALTO_FILA
            if y > dibujo.ALTO - 70:
                dibujo.texto(pantalla, "…", 560, y, 21)
                break

        if not valido:
            dibujo.texto(pantalla, motivo, 560, dibujo.ALTO - 56, 20, dibujo.PELIGRO)
        dibujo.texto(pantalla, self.mensaje, 20, dibujo.ALTO - 30, 20, dibujo.TEXTO_SUAVE)

        # Drag feedback: mostrar miniatura mientras se arrastra
        if self.dragging_name:
            try:
                carta_drag = coleccion.crear_carta(self.dragging_name)
                mini = dibujo.cargar_imagen(carta_drag.imagen, (80, 80)) if carta_drag.imagen else None
                mx, my = self.dragging_pos
                if mini is not None:
                    pantalla.blit(mini, (mx - mini.get_width() // 2, my - mini.get_height() // 2))
                else:
                    pygame.draw.rect(pantalla, dibujo.PANEL_CLARO, pygame.Rect(mx - 40, my - 20, 80, 40))
                    dibujo.texto(pantalla, carta_drag.nombre[:18], mx, my, 16)
            except Exception:
                pass

        # Inspección: la carta bajo el cursor se muestra ampliada con su arte.
        pos = pygame.mouse.get_pos()
        # Colección: entries pueden contener rect, nombre, rect_plus, rect_minus
        for entry in self.filas_coleccion:
            rect = entry[0]
            nombre = entry[1]
            if rect.collidepoint(pos):
                dibujo.dibujar_carta_grande(pantalla, coleccion.crear_carta(nombre), pos,
                                            solo_imagen=True)
                break
        else:
            for rect, nombre in self.filas_mazo:
                if rect.collidepoint(pos):
                    dibujo.dibujar_carta_grande(pantalla, coleccion.crear_carta(nombre), pos,
                                                solo_imagen=True)
                    break


# --- Nueva carta con PNG --------------------------------------------------------

class EscenaNuevaCarta(Escena):
    def __init__(self, app):
        super().__init__(app)
        x = 60
        self.campo_nombre = CampoTexto(pygame.Rect(x, 140, 320, 42), "nombre de la carta...")
        self.coste, self.fuerza = 3, 3
        self.botones_stats = {
            "coste-": Boton(pygame.Rect(x, 210, 36, 36), "-"),
            "coste+": Boton(pygame.Rect(x + 150, 210, 36, 36), "+"),
            "fuerza-": Boton(pygame.Rect(x, 265, 36, 36), "-"),
            "fuerza+": Boton(pygame.Rect(x + 150, 265, 36, 36), "+"),
        }
        self.selector_habilidad = Selector(pygame.Rect(x, 330, 380, 42),
                                           list(PRESETS_HABILIDAD))
        imagenes = ["(sin imagen)"] + [p.name for p in app.coleccion.imagenes_disponibles()]
        self.selector_imagen = Selector(pygame.Rect(x, 400, 380, 42), imagenes)
        self.boton_crear = Boton(pygame.Rect(x, 470, 200, 48), "Crear carta", 26,
                                 color=(40, 90, 60))
        self.boton_volver = Boton(pygame.Rect(x + 220, 470, 160, 48), "Volver", 26)
        self.mensaje = ""

    def _carta_previa(self):
        from ..cartas import Aliado, TIPO_ALIADO
        ruta = None
        if self.selector_imagen.valor != "(sin imagen)":
            ruta = str(self.app.coleccion.carpeta / self.selector_imagen.valor)
        return Aliado(nombre=self.campo_nombre.texto or "Mi criatura", tipo=TIPO_ALIADO,
                      coste=self.coste, fuerza=self.fuerza, imagen=ruta)

    def manejar(self, evento) -> None:
        self.campo_nombre.manejar(evento)
        self.selector_habilidad.manejar(evento)
        self.selector_imagen.manejar(evento)
        if self.botones_stats["coste-"].pulsado(evento):
            self.coste = max(1, self.coste - 1)
        elif self.botones_stats["coste+"].pulsado(evento):
            self.coste = min(10, self.coste + 1)
        elif self.botones_stats["fuerza-"].pulsado(evento):
            self.fuerza = max(1, self.fuerza - 1)
        elif self.botones_stats["fuerza+"].pulsado(evento):
            self.fuerza = min(10, self.fuerza + 1)
        elif self.boton_crear.pulsado(evento):
            ruta = None
            if self.selector_imagen.valor != "(sin imagen)":
                ruta = str(self.app.coleccion.carpeta / self.selector_imagen.valor)
            _, self.mensaje = self.app.coleccion.crear_personalizada(
                self.campo_nombre.texto, self.coste, self.fuerza,
                self.selector_habilidad.valor, ruta)
        elif self.boton_volver.pulsado(evento):
            self.app.cambiar(EscenaMenu(self.app))

    def dibujar(self, pantalla) -> None:
        pantalla.fill(dibujo.FONDO)
        x = 60
        dibujo.texto(pantalla, "Crear carta personalizada", x, 30, 34, dibujo.ACENTO)
        dibujo.texto(pantalla,
                     f"Sube tu arte copiando un PNG a la carpeta '{self.app.coleccion.carpeta}/'",
                     x, 75, 22, dibujo.TEXTO_SUAVE)
        dibujo.texto(pantalla, "y elígelo abajo. La carta quedará disponible en tus mazos.",
                     x, 98, 22, dibujo.TEXTO_SUAVE)

        self.campo_nombre.dibujar(pantalla)
        dibujo.texto(pantalla, f"Coste: {self.coste}", x + 55, 218, 24)
        dibujo.texto(pantalla, f"Fuerza: {self.fuerza}", x + 50, 273, 24)
        for boton in self.botones_stats.values():
            boton.dibujar(pantalla)
        dibujo.texto(pantalla, "Habilidad:", x, 312, 20, dibujo.TEXTO_SUAVE)
        self.selector_habilidad.dibujar(pantalla)
        preset = PRESETS_HABILIDAD[self.selector_habilidad.valor]
        dibujo.texto(pantalla, preset["descripcion"], x + 400, 342, 20, dibujo.TEXTO_SUAVE)
        dibujo.texto(pantalla, "Imagen (PNG):", x, 382, 20, dibujo.TEXTO_SUAVE)
        self.selector_imagen.dibujar(pantalla)
        self.boton_crear.dibujar(pantalla)
        self.boton_volver.dibujar(pantalla)

        # Vista previa a la derecha.
        dibujo.texto(pantalla, "Vista previa", 780, 110, 24, dibujo.TEXTO_SUAVE)
        dibujo.dibujar_carta(pantalla, self._carta_previa(),
                             pygame.Rect(740, 140, 220, 310))
        if self.mensaje:
            color = dibujo.EXITO if "creada" in self.mensaje else dibujo.PELIGRO
            dibujo.texto(pantalla, self.mensaje, x, 545, 24, color)


# --- Árbol de habilidades -------------------------------------------------------

class EscenaArbol(Escena):
    def __init__(self, app):
        super().__init__(app)
        self.boton_volver = Boton(pygame.Rect(dibujo.ANCHO - 180, 20, 150, 42), "Volver")
        self.botones_nodos: list[tuple[Boton, str]] = []
        self.mensaje = ""
        self._armar_botones()

    def _armar_botones(self) -> None:
        self.botones_nodos = []
        ramas: dict[str, list] = {}
        for nodo in ARBOL.values():
            ramas.setdefault(nodo.rama, []).append(nodo)
        for columna, (_, nodos) in enumerate(ramas.items()):
            for fila, nodo in enumerate(nodos):
                rect = pygame.Rect(60 + columna * 350, 150 + fila * 150, 300, 110)
                self.botones_nodos.append((Boton(rect, "", 20), nodo.id))

    def manejar(self, evento) -> None:
        if self.boton_volver.pulsado(evento):
            self.app.perfil.guardar(self.app.ruta_perfil)
            self.app.cambiar(EscenaMenu(self.app))
            return
        for boton, nodo_id in self.botones_nodos:
            if boton.pulsado(evento):
                exito, self.mensaje = self.app.perfil.desbloquear(nodo_id)
                if exito:
                    self.app.perfil.guardar(self.app.ruta_perfil)

    def dibujar(self, pantalla) -> None:
        pantalla.fill(dibujo.FONDO)
        dibujo.texto(pantalla, "Árbol de habilidades", 60, 30, 34, dibujo.ACENTO)
        dibujo.texto(pantalla, f"Puntos disponibles: {self.app.perfil.puntos}",
                     60, 78, 26, dibujo.TEXTO)
        ramas = sorted({nodo.rama for nodo in ARBOL.values()})
        for columna, rama in enumerate(ramas):
            dibujo.texto(pantalla, f"Rama {rama}", 60 + columna * 350, 118, 24, dibujo.TEXTO_SUAVE)
        self.boton_volver.dibujar(pantalla)

        perfil = self.app.perfil
        for boton, nodo_id in self.botones_nodos:
            nodo = ARBOL[nodo_id]
            desbloqueado = nodo_id in perfil.nodos_desbloqueados
            disponible, _ = perfil.puede_desbloquear(nodo_id)
            if desbloqueado:
                fondo = (40, 90, 60)
            elif disponible:
                fondo = dibujo.PANEL_CLARO
            else:
                fondo = dibujo.PANEL
            pygame.draw.rect(pantalla, fondo, boton.rect, border_radius=8)
            pygame.draw.rect(pantalla, dibujo.BORDE, boton.rect, 1, border_radius=8)
            estado = "Desbloqueado" if desbloqueado else f"coste: {nodo.coste} pts"
            dibujo.texto(pantalla, nodo.nombre, boton.rect.x + 12, boton.rect.y + 10, 24)
            dibujo.texto(pantalla, estado, boton.rect.x + 12, boton.rect.y + 38, 20,
                         dibujo.EXITO if desbloqueado else dibujo.ACENTO)
            # Descripción en dos líneas si hace falta.
            palabras, lineas, actual = nodo.descripcion.split(), [], ""
            for palabra in palabras:
                if dibujo.fuente(18).size(actual + " " + palabra)[0] > boton.rect.w - 24:
                    lineas.append(actual)
                    actual = palabra
                else:
                    actual = (actual + " " + palabra).strip()
            lineas.append(actual)
            for i, linea in enumerate(lineas[:2]):
                dibujo.texto(pantalla, linea, boton.rect.x + 12, boton.rect.y + 62 + i * 20,
                             18, dibujo.TEXTO_SUAVE)
        if self.mensaje:
            dibujo.texto(pantalla, self.mensaje, 60, dibujo.ALTO - 40, 22, dibujo.TEXTO)
