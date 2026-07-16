"""Genera `demo/index.html`: un front HTML con capturas reales del juego.

Ejecuta la interfaz pygame en modo headless (SDL dummy), recorre las escenas,
juega una partida real respondiendo a las solicitudes del motor como lo haría
un jugador, y captura pantallas que incrusta en un HTML autocontenido.

Uso:  python herramientas/generar_demo.py
"""

from __future__ import annotations

import base64
import io
import os
import random
import sys
import time
from pathlib import Path

os.environ.setdefault("SDL_VIDEODRIVER", "dummy")
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import pygame  # noqa: E402

from criatures_tcg.interfaz_grafica.app import Aplicacion  # noqa: E402
from criatures_tcg.interfaz_grafica import dibujo  # noqa: E402
from criatures_tcg.cartas import TIPO_ORO  # noqa: E402

CARPETA_DEMO = Path(__file__).resolve().parent.parent / "demo"


def capturar(app: Aplicacion) -> bytes:
    app.escena.dibujar(app.pantalla)
    pygame.display.flip()
    buffer = io.BytesIO()
    pygame.image.save(app.pantalla, buffer, "captura.png")
    return buffer.getvalue()


def clic(app: Aplicacion, pos) -> None:
    evento = pygame.event.Event(pygame.MOUSEBUTTONDOWN, pos=pos, button=1)
    app.escena.manejar(evento)


def responder_como_jugador(escena, maximo_turnos_humano: int = 6) -> None:
    """Juega la partida respondiendo a las solicitudes del motor con jugadas simples."""
    respondidas = 0
    inicio = time.time()
    ultima = None
    while escena.motor.ganador is None and respondidas < maximo_turnos_humano * 8:
        if time.time() - inicio > 30:
            break
        solicitud = escena.controlador.solicitud
        # Cada _pedir crea una Solicitud nueva: responder solo una vez a cada una.
        if solicitud is None or solicitud is ultima:
            time.sleep(0.005)
            continue
        ultima = solicitud
        if solicitud.tipo == "mulligan":
            escena.controlador.responder(False)
        elif solicitud.tipo == "guerra":
            escena.controlador.responder(None)
        elif solicitud.tipo == "anular":
            escena.controlador.responder(False)
        elif solicitud.tipo == "descartar":
            escena.controlador.responder(escena.humano.mano[0])
        elif solicitud.tipo == "oro":
            escena.controlador.responder(True)
        elif solicitud.tipo == "principal":
            jugador = escena.humano
            jugables = [c for c in jugador.mano
                        if c.tipo != TIPO_ORO and escena.motor.puede_pagar(jugador, c)]
            for carta in jugables:
                for habilidad in carta.habilidades:
                    if habilidad.objetivo == "aliado_rival" and not escena.ia.aliados:
                        break
                    if habilidad.objetivo == "aliado_propio" and not jugador.aliados:
                        break
                else:
                    escena.controlador.responder(carta)
                    break
            else:
                escena.controlador.responder(None)
        elif solicitud.tipo == "objetivo":
            escena.controlador.responder(solicitud.datos["candidatos"][0])
        elif solicitud.tipo == "atacantes":
            escena.controlador.responder(list(solicitud.datos["disponibles"]))
        elif solicitud.tipo == "bloqueos":
            escena.controlador.responder({})
        respondidas += 1
        # Deja de responder cuando el tablero ya tiene desarrollo que mostrar.
        if escena.motor.turno_numero >= maximo_turnos_humano * 2 and solicitud.tipo == "principal":
            break


def generar() -> Path:
    random.seed(11)
    app = Aplicacion(ruta_perfil="perfil_demo.json")
    capturas: list[tuple[str, str, bytes]] = []

    capturas.append(("Menú principal",
                     "Selector de mazo, acceso al constructor, creación de cartas y árbol de habilidades.",
                     capturar(app)))

    from criatures_tcg.interfaz_grafica.escenas import (
        EscenaArbol, EscenaDuelo, EscenaMazos, EscenaNuevaCarta)
    app.cambiar(EscenaMazos(app))
    capturas.append(("Constructor de mazos",
                     "Colección a la izquierda (clic para añadir), mazo a la derecha (clic para quitar), validación de 50 cartas.",
                     capturar(app)))

    nueva = EscenaNuevaCarta(app)
    nueva.campo_nombre.texto = "Nahuelito"
    nueva.coste, nueva.fuerza = 4, 5
    nueva.selector_habilidad.indice = list(nueva.selector_habilidad.opciones).index("feroz")
    if len(nueva.selector_imagen.opciones) > 1:
        nueva.selector_imagen.indice = 1
    app.cambiar(nueva)
    capturas.append(("Crear carta con tu PNG",
                     "Copia un PNG a cartas_personalizadas/, elígelo, define coste, fuerza y habilidad; la vista previa se actualiza en vivo.",
                     capturar(app)))

    app.cambiar(EscenaArbol(app))
    capturas.append(("Árbol de habilidades",
                     "Tres ramas (Guerrero, Machi, Mercader) con nodos encadenados; los puntos se ganan jugando.",
                     capturar(app)))

    app.cambiar(EscenaDuelo(app))
    capturas.append(("Duelo local (2 jugadores)",
                     "Cada jugador elige su mazo; entre decisiones, una pantalla de traspaso "
                     "oculta las manos para jugar en el mismo equipo.",
                     capturar(app)))

    from criatures_tcg.interfaz_grafica.tablero import EscenaPartida
    partida = EscenaPartida(app, list(app.gestor_mazos.mazos)[0])
    app.cambiar(partida)
    responder_como_jugador(partida)
    for _ in range(3):
        capturar(app)  # asienta el estado del render
    capturas.append(("Campo de juego (partida real en curso)",
                     "Aliados rivales arriba, los tuyos al centro, tu mano abajo y el registro de la partida a la derecha. "
                     f"Captura tomada en el turno {partida.motor.turno_numero} de una partida jugada por el motor real.",
                     capturar(app)))

    # Inspección de cartas: cursor simulado sobre una carta de la mano.
    get_pos_original = pygame.mouse.get_pos
    partida.dibujar(app.pantalla)
    if partida.rects_mano:
        objetivo = max(partida.rects_mano,
                       key=lambda par: len(par[1].descripcion))[0].center
        pygame.mouse.get_pos = lambda: objetivo
        capturas.append(("Inspección de cartas (hover)",
                         "Al pasar el cursor sobre cualquier carta se abre el panel con su arte "
                         "completo, tipo, raza, coste, fuerza y el texto íntegro de la habilidad.",
                         capturar(app)))
        pygame.mouse.get_pos = get_pos_original

    # Visor de cementerios y destierro.
    partida.ver_cementerios = True
    capturas.append(("Visor de Cementerios y Destierro",
                     "El botón 'Cementerios' abre los cementerios de ambos jugadores con "
                     "miniaturas inspeccionables y el conteo del Destierro.",
                     capturar(app)))
    partida.ver_cementerios = False
    if partida.controlador.solicitud is not None:
        partida.controlador.responder(None)

    # Cartas importadas desde Excel (si la carpeta cartas/ fue importada).
    if app.coleccion.importadas:
        escena_mazos = EscenaMazos(app)
        app.cambiar(escena_mazos)
        escena_mazos.dibujar(app.pantalla)
        importada = next((r for r, n in escena_mazos.filas_coleccion
                          if n in app.coleccion.importadas), None)
        if importada is None:
            escena_mazos.desplazamiento = max(0, len(app.coleccion.nombres()) - 20)
            escena_mazos.dibujar(app.pantalla)
            importada = next((r for r, n in escena_mazos.filas_coleccion
                              if n in app.coleccion.importadas), None)
        if importada is not None:
            pygame.mouse.get_pos = lambda: importada.center
            capturas.append(("Cartas importadas desde Excel (carpeta cartas/)",
                             "Las cartas de la planilla (con su PNG mapeado por nombre de archivo) "
                             "quedan en la colección, con fondo verde, listas para tus mazos. "
                             "Se importan con: python -m criatures_tcg.importador",
                             capturar(app)))
            pygame.mouse.get_pos = get_pos_original

    pygame.quit()
    Path("perfil_demo.json").unlink(missing_ok=True)

    CARPETA_DEMO.mkdir(exist_ok=True)
    secciones = []
    for titulo, detalle, png in capturas:
        b64 = base64.b64encode(png).decode()
        secciones.append(f"""
    <section>
      <h2>{titulo}</h2>
      <p>{detalle}</p>
      <img src="data:image/png;base64,{b64}" alt="{titulo}">
    </section>""")

    html = f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Criatures TCG — Demo de ejecución</title>
<style>
  :root {{ color-scheme: dark; }}
  body {{ margin: 0; font-family: system-ui, sans-serif; background: #161b26;
         color: #e6e8ee; line-height: 1.5; }}
  header {{ text-align: center; padding: 2.5rem 1rem 1rem; }}
  h1 {{ color: #f0c43c; margin: 0 0 .3rem; }}
  header p {{ color: #a0a8b9; margin: 0; }}
  main {{ max-width: 1180px; margin: 0 auto; padding: 1rem; }}
  section {{ margin: 2.5rem 0; }}
  h2 {{ color: #f0c43c; border-bottom: 1px solid #3a4358; padding-bottom: .4rem; }}
  img {{ max-width: 100%; border: 1px solid #3a4358; border-radius: 8px; display: block; }}
  footer {{ text-align: center; color: #a0a8b9; padding: 2rem; font-size: .9rem; }}
  code {{ background: #232a3b; padding: .1rem .4rem; border-radius: 4px; }}
</style>
</head>
<body>
<header>
  <h1>Criatures TCG — Mitos del Sur</h1>
  <p>Capturas generadas ejecutando la interfaz pygame real en modo headless.</p>
  <p>Para jugar: <code>python -m criatures_tcg --gui</code></p>
</header>
<main>{''.join(secciones)}</main>
<footer>Generado por <code>herramientas/generar_demo.py</code></footer>
</body>
</html>
"""
    salida = CARPETA_DEMO / "index.html"
    salida.write_text(html, encoding="utf-8")
    return salida


if __name__ == "__main__":
    ruta = generar()
    print(f"Demo generado en: {ruta}")
