"""Campo de juego: la escena de partida y el controlador gráfico del humano.

El motor corre en un hilo aparte. Cuando necesita una decisión del humano,
el ControladorGrafico publica una `Solicitud` y bloquea en una cola hasta que
la escena (hilo principal de pygame) responde con la elección del jugador.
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

    def elegir_oro(self, motor, jugador, oros):
        return oros[0] if self._pedir("oro", cantidad=len(oros)) else None

    def fase_principal(self, motor, jugador) -> None:
        while True:
            carta = self._pedir("principal")
            if carta is None:
                return
            if not motor.jugar_carta(jugador, carta):
                motor.log("  ✋ No puedes pagar esa carta.")

    def elegir_aliado(self, motor, jugador, candidatos, habilidad):
        return self._pedir("objetivo", candidatos=candidatos, habilidad=habilidad)

    def elegir_atacantes(self, motor, jugador, disponibles):
        return self._pedir("atacantes", disponibles=disponibles)

    def elegir_bloqueos(self, motor, jugador, atacantes, libres):
        return self._pedir("bloqueos", atacantes=atacantes, libres=libres)


INSTRUCCIONES = {
    "oro": "¿Bajar un oro este turno?",
    "principal": "Fase principal: haz clic en una carta de tu mano para jugarla.",
    "objetivo": "Elige un objetivo para la habilidad.",
    "atacantes": "Elige atacantes (clic para marcar) y confirma.",
    "bloqueos": "Clic en un atacante y luego en tu aliado para bloquear. Confirma al terminar.",
}


class EscenaPartida:
    def __init__(self, app, nombre_mazo: str):
        self.app = app
        self.registro: list[str] = []
        self.controlador = ControladorGrafico()

        mazo_humano = app.gestor_mazos.construir_mazo(nombre_mazo, app.coleccion)
        mazo_ia = app.gestor_mazos.construir_mazo(
            list(app.gestor_mazos.mazos)[0], app.coleccion)
        self.humano = Jugador("Tú", mazo_humano, self.controlador,
                              bonos=app.perfil.bonos_totales())
        self.ia = Jugador("La Máquina", mazo_ia, ControladorIA())
        self.motor = Motor(self.humano, self.ia, al_registrar=self._registrar)

        self.hilo = threading.Thread(target=self._correr_motor, daemon=True)
        self.hilo.start()

        self.seleccion: list = []          # atacantes marcados
        self.bloqueos: dict = {}           # id(atacante) -> bloqueador
        self.atacante_marcado = None       # para asignar bloqueos
        self.resultado_registrado = False

        self.boton_confirmar = Boton(pygame.Rect(560, 596, 150, 40), "Confirmar", 22,
                                     color=(40, 90, 60))
        self.boton_pasar = Boton(pygame.Rect(560, 596, 150, 40), "Terminar fase", 22)
        self.boton_si = Boton(pygame.Rect(520, 596, 90, 40), "Sí", 22, color=(40, 90, 60))
        self.boton_no = Boton(pygame.Rect(620, 596, 90, 40), "No", 22)
        self.boton_salir = Boton(pygame.Rect(dibujo.ANCHO - 170, dibujo.ALTO - 50, 150, 38),
                                 "Salir al menú", 20)

        self.rects_mano: list = []
        self.rects_propios: list = []
        self.rects_rivales: list = []

    # --- Hilo del motor ----------------------------------------------------------

    def _correr_motor(self) -> None:
        try:
            self.motor.jugar_partida()
        except PartidaAbandonada:
            pass

    def _registrar(self, mensaje: str) -> None:
        # La fuente por defecto de pygame no tiene emojis: nos quedamos con latin-1.
        limpio = mensaje.encode("latin-1", "ignore").decode("latin-1").strip()
        if limpio:
            self.registro.append(limpio)
            del self.registro[:-100]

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
        solicitud = self.controlador.solicitud
        if solicitud is None or evento.type != pygame.MOUSEBUTTONDOWN or evento.button != 1:
            return
        # Evita responder dos veces a la misma solicitud (doble clic rápido).
        if solicitud is getattr(self, "_solicitud_respondida", None):
            return

        tipo = solicitud.tipo
        if tipo == "oro":
            if self.boton_si.pulsado(evento):
                self._responder(True)
            elif self.boton_no.pulsado(evento):
                self._responder(False)

        elif tipo == "principal":
            if self.boton_pasar.pulsado(evento):
                self._responder(None)
                return
            carta = self._carta_en(evento.pos, self.rects_mano)
            if carta is not None and carta.tipo != TIPO_ORO:
                self._responder(carta)

        elif tipo == "objetivo":
            candidatos = solicitud.datos["candidatos"]
            carta = (self._carta_en(evento.pos, self.rects_propios)
                     or self._carta_en(evento.pos, self.rects_rivales))
            if carta in candidatos:
                self._responder(carta)

        elif tipo == "atacantes":
            if self.boton_confirmar.pulsado(evento):
                atacantes, self.seleccion = list(self.seleccion), []
                self._responder(atacantes)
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
                self._responder(bloqueos)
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

    def _responder(self, respuesta) -> None:
        self._solicitud_respondida = self.controlador.solicitud
        self.controlador.responder(respuesta)

    def _salir(self) -> None:
        if self.controlador.solicitud is not None:
            self._responder(ABANDONO)
        from .escenas import EscenaMenu
        self.app.cambiar(EscenaMenu(self.app))

    # --- Dibujo ---------------------------------------------------------------------

    def _fila_cartas(self, pantalla, cartas, dueno, y, alto_carta, marcadas=()) -> list:
        pares = []
        ancho_carta = int(alto_carta * 0.72)
        paso = min(ancho_carta + 8, max(40, 780 // max(1, len(cartas))))
        x = 20
        for carta in cartas:
            rect = pygame.Rect(x, y, ancho_carta, alto_carta)
            fuerza = self.motor.fuerza_efectiva(dueno, carta) if hasattr(carta, "fuerza") else None
            atenuada = bool(getattr(carta, "agotado", False))
            dibujo.dibujar_carta(pantalla, carta, rect, seleccionada=carta in marcadas,
                                 atenuada=atenuada, fuerza_mostrada=fuerza)
            pares.append((rect, carta))
            x += paso
        return pares

    def dibujar(self, pantalla) -> None:
        pantalla.fill((20, 36, 30))  # paño verde oscuro del campo de juego
        panel_x = 812
        pygame.draw.rect(pantalla, dibujo.PANEL, (panel_x, 0, dibujo.ANCHO - panel_x, dibujo.ALTO))

        # Info rival y sus aliados.
        dibujo.texto(pantalla,
                     f"{self.ia.nombre} — Castillo {max(0, self.ia.castillo)}  ·  "
                     f"Oros {self.ia.oros_en_juego}  ·  Mano {len(self.ia.mano)}",
                     20, 10, 24, dibujo.PELIGRO)
        solicitud = self.controlador.solicitud
        marcadas_rival = ()
        if solicitud and solicitud.tipo == "bloqueos":
            marcadas_rival = tuple(solicitud.datos["atacantes"])
        self.rects_rivales = self._fila_cartas(
            pantalla, list(self.ia.aliados), self.ia, 40, 120,
            marcadas=([self.atacante_marcado] if self.atacante_marcado else marcadas_rival))

        # Línea central e instrucción activa.
        pygame.draw.line(pantalla, dibujo.BORDE, (20, 180), (790, 180))
        if solicitud is not None:
            dibujo.texto(pantalla, INSTRUCCIONES[solicitud.tipo], 20, 192, 24, dibujo.ACENTO)
            if solicitud.tipo == "objetivo":
                habilidad = solicitud.datos["habilidad"]
                dibujo.texto(pantalla, f"{habilidad.nombre}: {habilidad.descripcion}",
                             20, 218, 20, dibujo.TEXTO_SUAVE)
        elif self.motor.ganador is None:
            dibujo.texto(pantalla, "Turno del rival...", 20, 192, 24, dibujo.TEXTO_SUAVE)

        # Mis aliados y mi mano.
        marcadas_propias = list(self.seleccion) + list(self.bloqueos.values())
        self.rects_propios = self._fila_cartas(
            pantalla, list(self.humano.aliados), self.humano, 248, 120, marcadas=marcadas_propias)
        pygame.draw.line(pantalla, dibujo.BORDE, (20, 392), (790, 392))
        dibujo.texto(pantalla, "Tu mano", 20, 400, 20, dibujo.TEXTO_SUAVE)
        self.rects_mano = self._fila_cartas(pantalla, list(self.humano.mano), self.humano, 424, 150)

        # Mi info y botones según la solicitud.
        dibujo.texto(pantalla,
                     f"{self.humano.nombre} — Castillo {max(0, self.humano.castillo)}  ·  "
                     f"Oro {self.humano.oro_disponible}/{self.humano.oros_en_juego}",
                     20, 604, 24, dibujo.EXITO)
        if solicitud is not None:
            if solicitud.tipo == "oro":
                self.boton_si.dibujar(pantalla)
                self.boton_no.dibujar(pantalla)
            elif solicitud.tipo == "principal":
                self.boton_pasar.dibujar(pantalla)
            elif solicitud.tipo in ("atacantes", "bloqueos"):
                self.boton_confirmar.dibujar(pantalla)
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
        self._dibujar_final(pantalla)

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
            victoria = self.motor.ganador is self.humano
            puntos = self.app.perfil.registrar_resultado(victoria)
            self.app.perfil.guardar(self.app.ruta_perfil)
            self._registrar(f"Ganas {puntos} punto(s) de habilidad.")
        velo = pygame.Surface((790, 120), pygame.SRCALPHA)
        velo.fill((0, 0, 0, 190))
        pantalla.blit(velo, (10, 240))
        mensaje = "¡VICTORIA!" if self.motor.ganador is self.humano else "DERROTA"
        color = dibujo.EXITO if self.motor.ganador is self.humano else dibujo.PELIGRO
        dibujo.texto(pantalla, mensaje, 405, 285, 54, color, centrado=True)
        dibujo.texto(pantalla, "Pulsa 'Salir al menú' para continuar.",
                     405, 330, 22, dibujo.TEXTO, centrado=True)
