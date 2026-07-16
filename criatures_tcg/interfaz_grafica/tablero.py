"""Campo de juego: la escena de partida y el controlador gráfico.

El motor corre en un hilo aparte. Cuando necesita una decisión de un jugador
humano, su ControladorGrafico publica una `Solicitud` y bloquea en una cola
hasta que la escena (hilo principal de pygame) responde con la elección.

Soporta dos modos:
- contra la IA (el humano siempre abajo), y
- duelo local de dos jugadores en el mismo equipo (hotseat): el tablero se
  dibuja desde la perspectiva de quien debe decidir, y una "cortina" de
  traspaso oculta la mano al cambiar de jugador.
"""

from __future__ import annotations

import queue
import threading

import pygame

from ..cartas import TIPO_ORO
from ..controladores import ControladorIA
from ..jugador import Jugador
from ..motor import Motor
from . import dibujo
from .widgets import Boton

ABANDONO = object()


class PartidaAbandonada(Exception):
    pass


class Solicitud:
    def __init__(self, tipo: str, datos: dict):
        self.tipo = tipo
        self.datos = datos


class ControladorGrafico:
    def __init__(self):
        self.solicitud: Solicitud | None = None
        self.cola: queue.Queue = queue.Queue()

    def _pedir(self, tipo: str, **datos):
        self.solicitud = Solicitud(tipo, datos)
        respuesta = self.cola.get()
        self.solicitud = None
        if respuesta is ABANDONO:
            raise PartidaAbandonada()
        return respuesta

    def responder(self, respuesta) -> None:
        self.cola.put(respuesta)

    # --- Interfaz que espera el motor ---------------------------------------

    def decidir_mulligan(self, motor, jugador):
        return bool(self._pedir("mulligan", mano=list(jugador.mano)))

    def elegir_oro(self, motor, jugador, oros):
        # Pedimos al UI que muestre las opciones concretas: devolvemos la
        # carta elegida (o None). `_pedir` retornará lo que la escena responda.
        respuesta = self._pedir("oro", oros=oros, cantidad=len(oros))
        return respuesta if respuesta in oros else None

    def elegir_descarte(self, motor, jugador):
        carta = self._pedir("descartar")
        return carta if carta in jugador.mano else jugador.mano[0]

    def fase_principal(self, motor, jugador) -> None:
        while True:
            carta = self._pedir("principal")
            if carta is None:
                return
            zona = "mano"
            if carta in jugador.cementerio:
                zona = "cementerio"
            elif carta in jugador.destierro:
                zona = "destierro"
            if not motor.jugar_carta(jugador, carta, zona_origen=zona):
                motor.log("  No puedes pagar esa carta.")

    def elegir_aliado(self, motor, jugador, candidatos, habilidad):
        return self._pedir("objetivo", candidatos=candidatos, habilidad=habilidad)

    def elegir_atacantes(self, motor, jugador, disponibles):
        return self._pedir("atacantes", disponibles=disponibles)

    def elegir_bloqueos(self, motor, jugador, atacantes, libres):
        return self._pedir("bloqueos", atacantes=atacantes, libres=libres)

    def elegir_talisman_guerra(self, motor, jugador, jugables):
        carta = self._pedir("guerra", jugables=jugables)
        return carta if carta in jugables else None

    def elegir_relampago(self, motor, jugador, jugables):
        # jugables es lista de (carta, zona); la escena responde con la tupla
        # elegida o None.
        eleccion = self._pedir("relampago", jugables=jugables)
        return eleccion if eleccion in jugables else None

    def decidir_anulacion(self, motor, jugador, carta_rival, anulaciones):
        acepta = self._pedir("anular", carta_rival=carta_rival, anulaciones=anulaciones)
        return anulaciones[0] if acepta else None


INSTRUCCIONES = {
    "mulligan": "¿Mulligan? Devuelves tu mano y robas una carta menos.",
    "oro": "¿Poner un Oro en tu Reserva? (debe ser tu primera carta de la fase)",
    "descartar": "Límite de mano (8): haz clic en la carta que descartas.",
    "principal": "Fase principal: haz clic en una carta de tu mano para jugarla.",
    "objetivo": "Elige un objetivo para la habilidad.",
    "atacantes": "Elige atacantes (clic para marcar) y confirma.",
    "guerra": "Guerra de Talismanes: clic en un Talismán de tu mano o pasa.",
    "relampago": "Prioridad: clic en una carta Relámpago de tu mano o pasa.",
    "anular": "El rival juega una carta. ¿Respondes con tu Anulación?",
    "bloqueos": "Clic en un atacante y luego en tu aliado para bloquear. Confirma al terminar.",
}


class EscenaPartida:
    def __init__(self, app, nombre_mazo: str, nombre_mazo_rival: str | None = None,
                 dos_jugadores: bool = False):
        self.app = app
        self.registro: list[str] = []
        self.dos_jugadores = dos_jugadores

        gestor, coleccion = app.gestor_mazos, app.coleccion
        if not gestor.mazos:
            raise ValueError("No hay mazos disponibles para iniciar la partida.")
        if nombre_mazo not in gestor.mazos:
            raise ValueError(f"Mazo no encontrado: {nombre_mazo}")
        if nombre_mazo_rival:
            if nombre_mazo_rival not in gestor.mazos:
                raise ValueError(f"Mazo rival no encontrado: {nombre_mazo_rival}")
            nombre_rival = nombre_mazo_rival
        else:
            nombre_rival = next(iter(gestor.mazos))
        mazo1 = gestor.construir_mazo(nombre_mazo, coleccion)
        mazo2 = gestor.construir_mazo(nombre_rival, coleccion)

        if dos_jugadores:
            # Duelo local sin bonos del perfil, para que sea parejo.
            self.j1 = Jugador("Jugador 1", mazo1, ControladorGrafico())
            self.j2 = Jugador("Jugador 2", mazo2, ControladorGrafico())
        else:
            self.j1 = Jugador("Tú", mazo1, ControladorGrafico(),
                              bonos=app.perfil.bonos_totales())
            self.j2 = Jugador("La Máquina", mazo2, ControladorIA())

        # Alias de compatibilidad para pruebas y herramientas existentes.
        self.humano, self.ia = self.j1, self.j2
        self.controlador = self.j1.controlador

        self.motor = Motor(self.j1, self.j2, al_registrar=self._registrar)
        self.perspectiva = self.j1  # jugador dibujado abajo, con su mano visible

        self.hilo = None
        self.pregame_inicial = True
        self.mostrar_seleccion_oro = False
        self.oro_inicial_seleccionado = None
        self.oro_inicial_visible = False
        self.dado_jugador: int | None = None
        self.dado_oponente: int | None = None
        self.boton_lanzar_dado = Boton(pygame.Rect(618, 190, 176, 34), "Lanzar dado", 22,
                                      color=(40, 90, 60))

        self.seleccion: list = []          # atacantes marcados
        self.bloqueos: dict = {}           # id(atacante) -> bloqueador
        self.atacante_marcado = None       # para asignar bloqueos
        self.resultado_registrado = False
        self._solicitud_respondida = None

        self.boton_confirmar = Boton(pygame.Rect(618, 240, 176, 34), "Confirmar", 22,
                                     color=(40, 90, 60))
        self.boton_pasar = Boton(pygame.Rect(618, 240, 176, 34), "Terminar fase", 22)
        self.boton_si = Boton(pygame.Rect(618, 240, 84, 34), "Sí", 22, color=(40, 90, 60))
        self.boton_no = Boton(pygame.Rect(710, 240, 84, 34), "No", 22)
        self.boton_salir = Boton(pygame.Rect(dibujo.ANCHO - 170, dibujo.ALTO - 50, 150, 38),
                                 "Salir al menú", 20)
        self.boton_cortina = Boton(
            pygame.Rect(dibujo.ANCHO // 2 - 170, 400, 340, 56), "Mostrar mi campo", 26,
            color=(40, 90, 60))

        self.ver_cementerios = False
        self.boton_cementerios = Boton(
            pygame.Rect(dibujo.ANCHO - 170, dibujo.ALTO - 94, 150, 36), "Cementerios", 20)

        self.rects_mano: list = []
        self.rects_propios: list = []
        self.rects_rivales: list = []
        self.rects_cementerio: list = []
        self.rects_zonas: list = []  # cartas visibles en los slots y la Línea de Apoyo
        self.rects_oro_elegibles: list = []
        self.rects_oro_seleccion: list = []
        self.rect_mazo_inicial: pygame.Rect | None = None
        self.dragging_card = None
        self.dragging_pos = (0, 0)
        self._mouse_down_card = None
        self._mouse_down_pos = (0, 0)

    # --- Hilo del motor ----------------------------------------------------------

    def _correr_motor(self, activo: int = 0) -> None:
        try:
            self.motor.jugar_partida(activo)
        except PartidaAbandonada:
            pass

    def _registrar(self, mensaje: str) -> None:
        # La fuente por defecto de pygame no tiene emojis: nos quedamos con latin-1.
        limpio = mensaje.encode("latin-1", "ignore").decode("latin-1").strip()
        if limpio:
            self.registro.append(limpio)
            del self.registro[:-100]

    # --- Solicitudes ---------------------------------------------------------------

    def _controlador_de(self, jugador) -> ControladorGrafico | None:
        controlador = jugador.controlador
        return controlador if isinstance(controlador, ControladorGrafico) else None

    def _solicitud_activa(self):
        """(jugador, solicitud) del controlador gráfico con una petición pendiente."""
        for jugador in (self.j1, self.j2):
            controlador = self._controlador_de(jugador)
            if controlador is not None and controlador.solicitud is not None:
                return jugador, controlador.solicitud
        return None, None

    def _responder(self, jugador, respuesta) -> None:
        controlador = self._controlador_de(jugador)
        self._solicitud_respondida = controlador.solicitud
        controlador.responder(respuesta)

    def _hay_cortina(self, duenio) -> bool:
        return (self.dos_jugadores and duenio is not None
                and duenio is not self.perspectiva)

    # --- Entrada -------------------------------------------------------------------

    def _carta_en(self, pos, pares) -> object | None:
        for rect, carta in pares:
            if rect.collidepoint(pos):
                return carta
        return None


    def manejar(self, evento) -> None:
        if self.boton_salir.pulsado(evento):
            self._salir()
            return
        if self.boton_cementerios.pulsado(evento):
            self.ver_cementerios = not self.ver_cementerios
            return

        if self.pregame_inicial:
            if evento.type == pygame.MOUSEBUTTONDOWN and evento.button == 3:
                if self.rect_mazo_inicial and self.rect_mazo_inicial.collidepoint(evento.pos):
                    self.mostrar_seleccion_oro = not self.mostrar_seleccion_oro
                    if not self.mostrar_seleccion_oro:
                        self.rects_oro_seleccion = []
                    return
            if self.mostrar_seleccion_oro and evento.type == pygame.MOUSEBUTTONDOWN and evento.button == 1:
                carta = self._carta_en(evento.pos, self.rects_oro_seleccion)
                if carta is not None and getattr(carta, "tipo", None) == TIPO_ORO:
                    if carta in self.j1.castillo:
                        self.j1.castillo.remove(carta)
                        self.j1.reserva_oro.append(carta)
                    self.oro_inicial_seleccionado = carta
                    self.mostrar_seleccion_oro = False
                    self.rects_oro_seleccion = []
                    self._seleccionar_oro_ia()
                return
            if self.oro_inicial_seleccionado and self.boton_lanzar_dado.pulsado(evento):
                import random
                self.dado_jugador = random.randint(1, 6)
                self.dado_oponente = random.randint(1, 6)
                while self.dado_jugador == self.dado_oponente:
                    self.dado_jugador = random.randint(1, 6)
                    self.dado_oponente = random.randint(1, 6)
                self.oro_inicial_visible = True
                activo = 0 if self.dado_jugador > self.dado_oponente else 1
                self.pregame_inicial = False
                self.hilo = threading.Thread(target=self._correr_motor, args=(activo,), daemon=True)
                self.hilo.start()
                return

        duenio, solicitud = self._solicitud_activa()

        if self._hay_cortina(duenio):
            if self.boton_cortina.pulsado(evento):
                # Traspaso: ahora el tablero se ve desde el otro lado.
                self.perspectiva = duenio
                self.seleccion, self.bloqueos, self.atacante_marcado = [], {}, None
            return

        # Drag handling: track mouse-down on hand, start dragging after small move,
        # and on mouse-up attempt to drop to field if the current request allows it.
        if evento.type == pygame.MOUSEBUTTONDOWN and evento.button == 1:
            clicked = self._carta_en(evento.pos, self.rects_mano)
            if clicked:
                self._mouse_down_card = clicked
                self._mouse_down_pos = evento.pos
            # continue to allow normal click handling below

        if evento.type == pygame.MOUSEMOTION:
            if self._mouse_down_card and not self.dragging_card:
                dx = abs(evento.pos[0] - self._mouse_down_pos[0])
                dy = abs(evento.pos[1] - self._mouse_down_pos[1])
                if dx + dy > 8:
                    self.dragging_card = self._mouse_down_card
                    self.dragging_pos = evento.pos
            if self.dragging_card:
                self.dragging_pos = evento.pos
            # allow other handlers to process motion as needed

        if evento.type == pygame.MOUSEBUTTONUP and evento.button == 1:
            if self.dragging_card:
                # Attempt drop: only if there is an active request and it's the player's turn
                if solicitud is not None and duenio is self.perspectiva and solicitud.tipo in ("principal", "guerra", "relampago"):
                    # check if released over a zone (field area)
                    dest = self._carta_en(evento.pos, self.rects_propios + self.rects_rivales + self.rects_zonas)
                    if dest is not None or evento.pos[0] > self.X_FRANJAS:
                        # respond with the card to attempt to play it
                        self._responder(duenio, self.dragging_card)
                self.dragging_card = None
                self._mouse_down_card = None
                return

        if solicitud is None or evento.type != pygame.MOUSEBUTTONDOWN or evento.button != 1:
            return
        # Evita responder dos veces a la misma solicitud (doble clic rápido).
        if solicitud is self._solicitud_respondida:
            return

        tipo = solicitud.tipo
        if tipo == "mulligan":
            if self.boton_si.pulsado(evento):
                self._responder(duenio, True)
            elif self.boton_no.pulsado(evento):
                self._responder(duenio, False)

        elif tipo == "oro":
            # The request includes the candidate oro cards in solicitud.datos['oros'].
            # Allow clicking a specific Oro in hand to choose it, or 'No' to skip.
            if self.boton_no.pulsado(evento):
                self._responder(duenio, None)
                return
            if self.boton_si.pulsado(evento):
                oros = solicitud.datos.get("oros", [])
                self._responder(duenio, oros[0] if oros else None)
                return

            carta = self._carta_en(evento.pos, self.rects_mano)
            if carta is None:
                carta = self._carta_en(evento.pos, self.rects_oro_elegibles)
            if carta is not None and getattr(carta, "tipo", None) == TIPO_ORO:
                self._responder(duenio, carta)
                return

        elif tipo == "descartar":
            carta = self._carta_en(evento.pos, self.rects_mano)
            if carta is not None:
                self._responder(duenio, carta)

        elif tipo == "guerra":
            if self.boton_pasar.pulsado(evento):
                self._responder(duenio, None)
                return
            carta = self._carta_en(evento.pos, self.rects_mano)
            if carta in solicitud.datos["jugables"]:
                self._responder(duenio, carta)

        elif tipo == "relampago":
            if self.boton_pasar.pulsado(evento):
                self._responder(duenio, None)
                return
            carta = self._carta_en(evento.pos, self.rects_mano)
            # jugables es lista de (carta, zona); se responde con la tupla.
            par = next((cz for cz in solicitud.datos["jugables"] if cz[0] is carta), None)
            if par is not None:
                self._responder(duenio, par)

        elif tipo == "anular":
            if self.boton_si.pulsado(evento):
                self._responder(duenio, True)
            elif self.boton_no.pulsado(evento):
                self._responder(duenio, False)

        elif tipo == "principal":
            if self.boton_pasar.pulsado(evento):
                self._responder(duenio, None)
                return
            carta = self._carta_en(evento.pos, self.rects_mano)
            if carta is not None and carta.tipo != TIPO_ORO:
                self._responder(duenio, carta)

        elif tipo == "objetivo":
            candidatos = solicitud.datos["candidatos"]
            carta = (self._carta_en(evento.pos, self.rects_propios)
                     or self._carta_en(evento.pos, self.rects_rivales))
            if carta in candidatos:
                self._responder(duenio, carta)

        elif tipo == "atacantes":
            if self.boton_confirmar.pulsado(evento):
                atacantes, self.seleccion = list(self.seleccion), []
                self._responder(duenio, atacantes)
                return
            carta = self._carta_en(evento.pos, self.rects_propios)
            if carta in solicitud.datos["disponibles"]:
                if carta in self.seleccion:
                    self.seleccion.remove(carta)
                else:
                    self.seleccion.append(carta)

        elif tipo == "bloqueos":
            if self.boton_confirmar.pulsado(evento):
                bloqueos, self.bloqueos, self.atacante_marcado = dict(self.bloqueos), {}, None
                self._responder(duenio, bloqueos)
                return
            atacante = self._carta_en(evento.pos, self.rects_rivales)
            if atacante in solicitud.datos["atacantes"]:
                self.atacante_marcado = atacante
                return
            bloqueador = self._carta_en(evento.pos, self.rects_propios)
            if (bloqueador in solicitud.datos["libres"]
                    and self.atacante_marcado is not None
                    and bloqueador not in self.bloqueos.values()):
                self.bloqueos[id(self.atacante_marcado)] = bloqueador
                self.atacante_marcado = None

    def _seleccionar_oro_ia(self) -> None:
        if self.j2.reserva_oro:
            return
        oro = next((c for c in self.j2.castillo if c.tipo == TIPO_ORO and not c.habilidades), None)
        if oro is not None:
            self.j2.castillo.remove(oro)
            self.j2.reserva_oro.append(oro)

    def _salir(self) -> None:
        for jugador in (self.j1, self.j2):
            controlador = self._controlador_de(jugador)
            if controlador is not None and controlador.solicitud is not None:
                controlador.responder(ABANDONO)
        from .escenas import EscenaMenu
        self.app.cambiar(EscenaMenu(self.app))

    # --- Dibujo ---------------------------------------------------------------------

    ALTO_FRANJA = 72
    X_FRANJAS = 172

    def _cartas_en_franja(self, pantalla, cartas, dueno, rect, marcadas=()) -> list:
        """Dibuja cartas dentro de un rectángulo y devuelve (rect, carta) por cada una."""
        pares = []
        alto_carta = rect.h - 6
        ancho_carta = int(alto_carta * 0.72)
        paso = min(ancho_carta + 6, max(28, (rect.w - 16) // max(1, len(cartas))))
        x = rect.x + 8
        for carta in cartas:
            r = pygame.Rect(x, rect.y + 3, ancho_carta, alto_carta)
            fuerza = self.motor.fuerza_efectiva(dueno, carta) if hasattr(carta, "fuerza") else None
            # detect if this is a hand area wanting thumbnails (we decide by rect height)
            if rect.h >= 140:
                # normal full card render
                dibujo.dibujar_carta(pantalla, carta, r, seleccionada=carta in marcadas,
                                     fuerza_mostrada=fuerza)
            else:
                # compact thumbnail: just the art and a simple border
                imagen = dibujo.cargar_imagen(carta.imagen, (r.w, r.h)) if carta.imagen else None
                if imagen is not None:
                    pantalla.blit(imagen, r)
                    pygame.draw.rect(pantalla, dibujo.BORDE, r, 1)
                else:
                    pygame.draw.rect(pantalla, dibujo.PANEL_CLARO, r)
                    pygame.draw.rect(pantalla, dibujo.BORDE, r, 1)
            pares.append((r, carta))
            x += paso
        return pares

    def _dibujar_franja(self, pantalla, cartas, dueno, y, titulo, color_borde, marcadas=()) -> list:
        """Una línea del campo (Ataque/Defensa/Apoyo), como en la Arena de Juego."""
        rect = pygame.Rect(self.X_FRANJAS, y, 800 - self.X_FRANJAS, self.ALTO_FRANJA)
        pygame.draw.rect(pantalla, (16, 30, 25), rect, border_radius=4)
        pygame.draw.rect(pantalla, color_borde, rect, 1, border_radius=4)
        if not cartas:
            # Franja vacía: la etiqueta centrada, como en el paño físico.
            dibujo.texto(pantalla, titulo.upper(), rect.centerx, rect.centery, 24,
                         (98, 110, 102), centrado=True)
            return []
        # Con cartas dentro, la etiqueta pasa a la esquina derecha para no taparlas.
        ancho_titulo = dibujo.fuente(14).size(titulo)[0]
        dibujo.texto(pantalla, titulo, rect.right - ancho_titulo - 6, rect.y + 2,
                     14, dibujo.TEXTO_SUAVE)
        return self._cartas_en_franja(pantalla, cartas, dueno, rect, marcadas)

    def _dibujar_slot(self, pantalla, x, y, etiqueta, tipo, jugador) -> None:
        """Un slot de zona de la columna izquierda (Mazo, Oros, Cementerio...)."""
        rect = pygame.Rect(x, y, 78, self.ALTO_FRANJA)
        pygame.draw.rect(pantalla, (14, 26, 22), rect, border_radius=4)
        pygame.draw.rect(pantalla, dibujo.BORDE, rect, 1, border_radius=4)
        dibujo.texto(pantalla, etiqueta, rect.centerx, rect.bottom - 8, 14,
                     dibujo.TEXTO_SUAVE, centrado=True)
        contenido = pygame.Rect(rect.x + 16, rect.y + 4, 46, rect.h - 20)
        if tipo == "mazo":
            dibujo.dibujar_dorso(pantalla, contenido, len(jugador.castillo))
            if jugador is self.perspectiva and self.pregame_inicial:
                self.rect_mazo_inicial = contenido.copy()
        elif tipo == "reserva":
            if getattr(jugador, "reserva_oro", None) and not self.oro_inicial_visible:
                dibujo.dibujar_dorso(pantalla, contenido, len(jugador.reserva_oro))
            elif getattr(jugador, "reserva_oro", None):
                oro = jugador.reserva_oro[-1]
                imagen = dibujo.cargar_imagen(oro.imagen, (contenido.w, contenido.h)) if oro.imagen else None
                if imagen is not None:
                    img_rect = imagen.get_rect(center=contenido.center)
                    pantalla.blit(imagen, img_rect)
                else:
                    dibujo.dibujar_pila_oro(pantalla, contenido, len(jugador.reserva_oro))
                self.rects_zonas.append((contenido.copy(), oro))
            else:
                dibujo.dibujar_pila_oro(pantalla, contenido, len(jugador.reserva_oro))
        elif tipo == "pagado":
            dibujo.dibujar_pila_oro(pantalla, contenido, len(jugador.oro_pagado), agotado=True)
        else:
            pila = getattr(jugador, tipo)  # cementerio / remocion / destierro
            if pila:
                dibujo.dibujar_carta(pantalla, pila[-1], contenido)
                self.rects_zonas.append((contenido.copy(), pila[-1]))
                dibujo.texto(pantalla, str(len(pila)), rect.right - 9, rect.y + 9, 18,
                             dibujo.ACENTO, centrado=True)

    def _dibujar_mitad(self, pantalla, jugador, y0, espejada, marcadas=()) -> list:
        """La mitad de un jugador: columna de zonas + las tres líneas.

        `espejada` (el rival) invierte el orden vertical para que la Línea de
        Ataque de ambos mire al centro del tablero, como en la mesa física.
        """
        franjas = [("Línea de Ataque", list(jugador.linea_ataque), (152, 64, 54)),
                   ("Línea de Defensa", list(jugador.linea_defensa), dibujo.BORDE),
                   ("Línea de Apoyo", list(jugador.linea_apoyo), (58, 118, 70))]
        filas_slots = [(("Remoción", "remocion"), ("O. Pagado", "pagado")),
                       (("Cementerio", "cementerio"), ("Castillo", "mazo")),
                       (("Destierro", "destierro"), ("Reserva", "reserva"))]
        if espejada:
            franjas.reverse()
            filas_slots.reverse()

        pares_lineas: list = []
        for indice, (titulo, cartas, color) in enumerate(franjas):
            y = y0 + indice * (self.ALTO_FRANJA + 6)
            pares = self._dibujar_franja(pantalla, cartas, jugador, y, titulo, color, marcadas)
            if titulo == "Línea de Apoyo":
                self.rects_zonas.extend(pares)  # tótems: solo hover, sin clics de combate
            else:
                pares_lineas.extend(pares)
            (etiqueta_a, tipo_a), (etiqueta_b, tipo_b) = filas_slots[indice]
            self._dibujar_slot(pantalla, 8, y, etiqueta_a, tipo_a, jugador)
            self._dibujar_slot(pantalla, 88, y, etiqueta_b, tipo_b, jugador)

        # Nombre y mano del rival en su borde exterior (la mano propia se ve abajo).
        if espejada:
            dibujo.texto(pantalla, f"{jugador.nombre}  ·  Mano: {len(jugador.mano)}",
                         798 - dibujo.fuente(16).size(
                             f"{jugador.nombre}  ·  Mano: {len(jugador.mano)}")[0],
                         y0 + 2, 16, dibujo.PELIGRO)
        return pares_lineas

    def _dibujar_cortina(self, pantalla, duenio) -> None:
        pantalla.fill(dibujo.FONDO)
        cx = dibujo.ANCHO // 2
        dibujo.texto(pantalla, f"Turno de {duenio.nombre}", cx, 260, 52,
                     dibujo.ACENTO, centrado=True)
        dibujo.texto(pantalla, "Pásale el equipo. Las manos son secretas.",
                     cx, 320, 26, dibujo.TEXTO_SUAVE, centrado=True)
        self.boton_cortina.dibujar(pantalla)
        self.boton_salir.dibujar(pantalla)

    def dibujar(self, pantalla) -> None:
        duenio, solicitud = self._solicitud_activa()
        if self._hay_cortina(duenio) and self.motor.ganador is None:
            self._dibujar_cortina(pantalla, duenio)
            return

        abajo = self.perspectiva
        arriba = self.motor.rival(abajo)
        pantalla.fill((20, 36, 30))  # paño verde oscuro de la Arena de Juego
        panel_x = 812
        pygame.draw.rect(pantalla, dibujo.PANEL, (panel_x, 0, dibujo.ANCHO - panel_x, dibujo.ALTO))
        self.rects_zonas = []

        # Mitad rival (espejada: su Línea de Ataque mira al centro).
        marcadas_rival = ()
        if solicitud and solicitud.tipo == "bloqueos":
            marcadas_rival = tuple(solicitud.datos["atacantes"])
        if self.atacante_marcado:
            marcadas_rival = (self.atacante_marcado,)
        self.rects_rivales = self._dibujar_mitad(pantalla, arriba, 4, espejada=True,
                                                 marcadas=marcadas_rival)

        # Banda central: instrucción de la fase y botones de decisión.
        if solicitud is not None and duenio is abajo:
            dibujo.texto(pantalla, INSTRUCCIONES[solicitud.tipo], 12, 242, 21, dibujo.ACENTO)
            if solicitud.tipo == "objetivo":
                habilidad = solicitud.datos["habilidad"]
                dibujo.texto(pantalla, f"{habilidad.nombre}: {habilidad.descripcion}",
                             12, 262, 16, dibujo.TEXTO_SUAVE)
            if solicitud.tipo in ("oro", "mulligan", "anular"):
                self.boton_si.dibujar(pantalla)
                self.boton_no.dibujar(pantalla)
            elif solicitud.tipo in ("principal", "guerra", "relampago"):
                self.boton_pasar.dibujar(pantalla)
            # If asking for initial oro, draw selectable thumbnails for the oros.
            if solicitud.tipo == "oro":
                oros = solicitud.datos.get("oros", [])
                x = 12
                y = 280
                self.rects_oro_elegibles = []
                dibujo.texto(pantalla, "Elige un Oro inicial:", x, y - 20, 18, dibujo.TEXTO_SUAVE)
                for oro in oros:
                    r = pygame.Rect(x, y, 48, 68)
                    imagen = dibujo.cargar_imagen(oro.imagen, (r.w, r.h)) if oro.imagen else None
                    if imagen:
                        pantalla.blit(imagen, r)
                    else:
                        pygame.draw.rect(pantalla, dibujo.PANEL_CLARO, r)
                    # do NOT draw borders — requirement: only image miniatura
                    self.rects_oro_elegibles.append((r, oro))
                    x += r.w + 8
            elif solicitud.tipo in ("atacantes", "bloqueos"):
                self.boton_confirmar.dibujar(pantalla)
        elif self.motor.ganador is None:
            espera = "Turno del rival..." if not self.dos_jugadores else "Resolviendo..."
            dibujo.texto(pantalla, espera, 12, 248, 22, dibujo.TEXTO_SUAVE)

        # Mitad propia.
        marcadas_propias = list(self.seleccion) + list(self.bloqueos.values())
        self.rects_propios = self._dibujar_mitad(pantalla, abajo, 282, espejada=False,
                                                 marcadas=marcadas_propias)

        # Franja de la mano propia.
        rect_mano = pygame.Rect(8, 516, 792, 158)
        pygame.draw.rect(pantalla, (16, 30, 25), rect_mano, border_radius=4)
        pygame.draw.rect(pantalla, dibujo.BORDE, rect_mano, 1, border_radius=4)
        dibujo.texto(pantalla, f"Tu mano  ·  {abajo.nombre}", rect_mano.x + 6,
                     rect_mano.y + 3, 15, dibujo.TEXTO_SUAVE)
        mano_rect = pygame.Rect(rect_mano.x, rect_mano.y + 18, rect_mano.w, rect_mano.h - 22)
        self.rects_mano = self._cartas_en_franja(pantalla, list(abajo.mano), abajo, mano_rect)

        if self.pregame_inicial and self.oro_inicial_seleccionado:
            dibujo.texto(pantalla, f"Oro inicial elegido: {self.oro_inicial_seleccionado.nombre}", 12, 680 - 30, 18, dibujo.ACENTO)
            if self.dado_jugador is not None and self.dado_oponente is not None:
                dibujo.texto(pantalla, f"Tira de dado: Tú {self.dado_jugador}  -  Rival {self.dado_oponente}", 300, 680 - 30, 18, dibujo.TEXTO_SUAVE)

        if self.pregame_inicial:
            if self.mostrar_seleccion_oro:
                self.rects_oro_seleccion = []
                ancho_celda = 40
                alto_celda = 56
                columnas = 10
                x0 = 12
                y0 = 100
                pygame.draw.rect(pantalla, (18, 26, 34), (x0 - 8, y0 - 28, columnas * (ancho_celda + 8) + 16, 240), border_radius=10)
                dibujo.texto(pantalla, "Selecciona tu Oro inicial (haz clic derecho en el mazo)", x0, y0 - 22, 18, dibujo.TEXTO_SUAVE)
                x, y = x0, y0
                for carta in list(self.j1.castillo):
                    r = pygame.Rect(x, y, ancho_celda, alto_celda)
                    imagen = dibujo.cargar_imagen(carta.imagen, (ancho_celda, alto_celda)) if carta.imagen else None
                    if imagen is not None:
                        pantalla.blit(imagen, r)
                    else:
                        pygame.draw.rect(pantalla, dibujo.PANEL_CLARO, r)
                    pygame.draw.rect(pantalla, dibujo.BORDE, r, 1, border_radius=4)
                    if carta.tipo == TIPO_ORO:
                        pygame.draw.rect(pantalla, (240, 196, 60), r, 2, border_radius=4)
                    self.rects_oro_seleccion.append((r, carta))
                    x += ancho_celda + 8
                    if x + ancho_celda > x0 + columnas * (ancho_celda + 8):
                        x = x0
                        y += alto_celda + 8
                if self.oro_inicial_seleccionado:
                    dibujo.texto(pantalla, f"Oro elegido: {self.oro_inicial_seleccionado.nombre}", x0, y + alto_celda + 16, 18, dibujo.ACENTO)
                self.boton_lanzar_dado.dibujar(pantalla)
            elif self.oro_inicial_seleccionado:
                dibujo.texto(pantalla, f"Oro inicial elegido: {self.oro_inicial_seleccionado.nombre}", 12, 680 - 30, 18, dibujo.ACENTO)
                self.boton_lanzar_dado.dibujar(pantalla)

        # hover preview for hand: show large art when mouse over a hand card
        pos = pygame.mouse.get_pos()
        carta_hover = self._carta_en(pos, self.rects_mano)
        if carta_hover:
            dibujo.dibujar_carta_grande(pantalla, carta_hover, pos, solo_imagen=True)

        # draw dragging thumbnail if any
        if self.dragging_card:
            mx, my = self.dragging_pos
            imagen = dibujo.cargar_imagen(self.dragging_card.imagen, (100, 100)) if self.dragging_card.imagen else None
            if imagen:
                pantalla.blit(imagen, (mx - imagen.get_width() // 2, my - imagen.get_height() // 2))

        self.boton_salir.dibujar(pantalla)

        # Registro de la partida (panel derecho).
        dibujo.texto(pantalla, "Registro", panel_x + 12, 10, 24, dibujo.ACENTO)
        lineas: list[str] = []
        for mensaje in self.registro[-30:]:
            lineas.extend(self._envolver(mensaje, dibujo.ANCHO - panel_x - 20, 18))
        maximo = (dibujo.ALTO - 60) // 19
        y = 40
        for linea in lineas[-maximo:]:
            dibujo.texto(pantalla, linea, panel_x + 10, y, 18, dibujo.TEXTO_SUAVE)
            y += 19
        self.boton_cementerios.dibujar(pantalla)
        self._dibujar_cementerios(pantalla, abajo, arriba)
        self._dibujar_final(pantalla)
        self._dibujar_inspeccion(pantalla, abajo, arriba)

    def _dibujar_cementerios(self, pantalla, abajo, arriba) -> None:
        """Visor de las zonas públicas: Cementerio, Remoción y Destierro.

        El Castillo nunca se muestra: sus cartas están boca abajo y solo se
        revelan al salir de él (botadas, removidas, desterradas o robadas).
        """
        self.rects_cementerio = []
        if not self.ver_cementerios:
            return
        fondo = pygame.Surface((790, 460), pygame.SRCALPHA)
        fondo.fill((10, 14, 20, 235))
        pantalla.blit(fondo, (10, 90))
        pygame.draw.rect(pantalla, dibujo.BORDE, (10, 90, 790, 460), 1)
        for indice, (dueno, titulo) in enumerate(((arriba, "Rival"), (abajo, "Tú"))):
            y_base = 100 + indice * 228
            dibujo.texto(pantalla,
                         f"{titulo} — Cementerio: {len(dueno.cementerio)}  ·  "
                         f"Remoción: {len(dueno.remocion)}  ·  "
                         f"Destierro: {len(dueno.destierro)}",
                         24, y_base, 22, dibujo.ACENTO)
            x = 24
            for carta in dueno.cementerio[-13:]:
                rect = pygame.Rect(x, y_base + 26, 52, 74)
                dibujo.dibujar_carta(pantalla, carta, rect)
                self.rects_cementerio.append((rect, carta))
                x += 58
            # Segunda fila: Remoción y Destierro (cartas retiradas del juego).
            x = 24
            y_retiradas = y_base + 108
            retiradas = ([("Remoción", c) for c in dueno.remocion[-7:]]
                         + [("Destierro", c) for c in dueno.destierro[-6:]])
            if retiradas:
                dibujo.texto(pantalla, "Removidas / Desterradas:", 24, y_retiradas - 2,
                             18, dibujo.TEXTO_SUAVE)
                for zona, carta in retiradas:
                    rect = pygame.Rect(x, y_retiradas + 18, 52, 74)
                    dibujo.dibujar_carta(pantalla, carta, rect, atenuada=(zona == "Destierro"))
                    self.rects_cementerio.append((rect, carta))
                    x += 58

    def _dibujar_inspeccion(self, pantalla, abajo, arriba) -> None:
        """Panel ampliado de la carta bajo el cursor (mano, líneas o cementerio)."""
        pos = pygame.mouse.get_pos()
        zonas = ((self.rects_cementerio, None), (self.rects_zonas, None),
                 (self.rects_mano, None),
                 (self.rects_propios, abajo), (self.rects_rivales, arriba))
        for pares, dueno in zonas:
            carta = self._carta_en(pos, pares)
            if carta is not None:
                fuerza = None
                if dueno is not None and hasattr(carta, "fuerza"):
                    fuerza = self.motor.fuerza_efectiva(dueno, carta)
                dibujo.dibujar_carta_grande(pantalla, carta, pos, fuerza=fuerza, solo_imagen=True)
                return

    def _envolver(self, mensaje: str, ancho: int, tamano: int) -> list[str]:
        palabras, lineas, actual = mensaje.split(), [], ""
        for palabra in palabras:
            candidata = (actual + " " + palabra).strip()
            if dibujo.fuente(tamano).size(candidata)[0] > ancho and actual:
                lineas.append(actual)
                actual = palabra
            else:
                actual = candidata
        if actual:
            lineas.append(actual)
        return lineas

    def _dibujar_final(self, pantalla) -> None:
        if self.motor.ganador is None:
            return
        if not self.resultado_registrado:
            self.resultado_registrado = True
            if not self.dos_jugadores:
                # Solo las partidas contra la IA dan puntos de habilidad.
                victoria = self.motor.ganador is self.j1
                puntos = self.app.perfil.registrar_resultado(victoria)
                self.app.perfil.guardar(self.app.ruta_perfil)
                self._registrar(f"Ganas {puntos} punto(s) de habilidad.")
        velo = pygame.Surface((790, 120), pygame.SRCALPHA)
        velo.fill((0, 0, 0, 190))
        pantalla.blit(velo, (10, 240))
        if self.dos_jugadores:
            mensaje = f"¡{self.motor.ganador.nombre} GANA!"
            color = dibujo.ACENTO
        else:
            mensaje = "¡VICTORIA!" if self.motor.ganador is self.j1 else "DERROTA"
            color = dibujo.EXITO if self.motor.ganador is self.j1 else dibujo.PELIGRO
        dibujo.texto(pantalla, mensaje, 405, 285, 54, color, centrado=True)
        dibujo.texto(pantalla, "Pulsa 'Salir al menú' para continuar.",
                     405, 330, 22, dibujo.TEXTO, centrado=True)
