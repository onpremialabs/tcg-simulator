"""Genera una partida de demostración VS IA con las cartas VK y vuelca su
flujo completo en texto plano.

Arma dos mazos "cargados" con las cartas cuyas habilidades el motor ya
ejecuta (extractor de la spec 006), de modo que una sola partida muestre los
efectos disparándose: robar, botar al Castillo rival, destruir el Aliado
objetivo, remover cartas del Castillo rival y hacer descartar al rival — no
solo combate. Sirve para revisar a ojo que los textos oficiales ocurren.

Uso:
    python herramientas/partida_demo_vk.py [semilla] [--juego ID] [--salida ARCHIVO]

Sin argumentos usa una semilla fija (partida reproducible) y escribe en
`docs/partida_demo_vk.txt`.
"""

from __future__ import annotations

import argparse
import random
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from criatures_tcg.coleccion import Coleccion
from criatures_tcg.controladores import ControladorIA
from criatures_tcg.definicion_juego import RegistroJuegos
from criatures_tcg.jugador import Jugador
from criatures_tcg.mazos import limite_copias
from criatures_tcg.motor import Motor

# Etiqueta de efecto -> texto legible para el resumen final.
NOMBRES_EFECTO = {
    "robar": "robar cartas",
    "botar_rival": "botar el Castillo rival",
    "remover_castillo": "remover cartas del Castillo rival",
    "destruir_objetivo": "destruir un Aliado rival",
    "desterrar_objetivo": "desterrar un Aliado rival",
    "descartar_rival": "hacer descartar al rival",
    "agrupar": "agrupar recurso a la Reserva",
    "buscar": "buscar una carta en el Castillo",
    "robar_control": "tomar el control de un Aliado rival",
    "rebote": "devolver un Aliado a la mano",
}


def cartas_con_efecto(coleccion: Coleccion) -> dict[str, list[str]]:
    """Nombre de carta -> etiquetas de sus efectos ejecutables (extraídos)."""
    resultado: dict[str, list[str]] = {}
    for nombre in coleccion.importadas:
        carta = coleccion.crear_carta(nombre)
        etiquetas = [getattr(h.efecto, "etiqueta", None) for h in carta.habilidades]
        etiquetas = [e for e in etiquetas if e]
        if etiquetas:
            resultado[nombre] = etiquetas
    return resultado


def armar_mazo_cargado(coleccion: Coleccion, definicion, nombres_efecto: list[str],
                       recurso: str, recursos_minimos: int = 17) -> list:
    """Mazo de `tamano_mazo`: cartas con efecto + al menos `recursos_minimos`
    de recurso, para que los efectos disparen pero haya con qué pagarlos."""
    mazo: list = []
    tope_cartas = definicion.tamano_mazo - recursos_minimos  # deja sitio al recurso
    for nombre in nombres_efecto:
        tope = min(limite_copias(nombre, coleccion, definicion) or definicion.copias_maximas,
                   definicion.copias_maximas)
        for _ in range(tope):
            if len(mazo) >= tope_cartas:
                break
            mazo.append(coleccion.crear_carta(nombre))
        if len(mazo) >= tope_cartas:
            break
    # Completar con el recurso base hasta el tamaño exacto.
    while len(mazo) < definicion.tamano_mazo:
        mazo.append(coleccion.crear_carta(recurso))
    return mazo


def generar(semilla: int, id_juego: str) -> tuple[str, Counter]:
    registro = RegistroJuegos()
    definicion = registro.obtener(id_juego)
    coleccion = Coleccion(definicion=definicion)

    efectos = cartas_con_efecto(coleccion)
    nombres_efecto = sorted(efectos)

    random.seed(semilla)
    j1 = Jugador("Jugador 1", armar_mazo_cargado(coleccion, definicion, nombres_efecto,
                                                 definicion.recurso),
                 ControladorIA(), definicion=definicion)
    j2 = Jugador("La Máquina", armar_mazo_cargado(coleccion, definicion, nombres_efecto,
                                                  definicion.recurso),
                 ControladorIA(), definicion=definicion)

    lineas: list[str] = []
    disparos: Counter = Counter()

    def registrar(mensaje: str) -> None:
        lineas.append(mensaje)
        for etiqueta, texto in NOMBRES_EFECTO.items():
            marca = "'" + etiqueta.replace("_", " ").title() + "'"
            if marca in mensaje and "activa" in mensaje:
                disparos[etiqueta] += 1

    motor = Motor(j1, j2, definicion=definicion, al_registrar=registrar)

    encabezado: list[str] = []
    encabezado.append("=" * 78)
    encabezado.append(f"PARTIDA DEMO VS IA — {definicion.nombre} (formato Crónicas)")
    encabezado.append(f"Mazos cargados con las cartas cuyos textos el motor ejecuta "
                      f"(spec 006) — semilla {semilla}")
    encabezado.append("=" * 78)
    encabezado.append("\nCartas con efecto ejecutable incluidas en ambos mazos "
                      f"({len(nombres_efecto)}):")
    for nombre in nombres_efecto:
        etqs = ", ".join(NOMBRES_EFECTO.get(e, e) for e in efectos[nombre])
        encabezado.append(f"  - {nombre}: {etqs}")
    encabezado.append("\n" + "=" * 78)
    encabezado.append("DESARROLLO DE LA PARTIDA")
    encabezado.append("=" * 78)

    ganador = motor.jugar_partida()

    cierre: list[str] = ["\n" + "=" * 78]
    if ganador:
        cierre.append(f"GANADOR: {ganador.nombre} en el turno {motor.turno_numero}.")
    else:
        cierre.append("Sin ganador dentro del tope de turnos.")
    cierre.append("\nEfectos de habilidad extraídos que dispararon en esta partida:")
    if disparos:
        for etiqueta, veces in disparos.most_common():
            cierre.append(f"  - {NOMBRES_EFECTO[etiqueta]}: {veces} vez/veces")
    else:
        cierre.append("  (ninguno esta vez; vuelve a correr con otra semilla)")
    cierre.append("=" * 78)

    return "\n".join(encabezado + lineas + cierre), disparos


def main() -> None:
    parser = argparse.ArgumentParser(description="Partida demo VS IA con cartas VK.")
    parser.add_argument("semilla", nargs="?", type=int, default=7,
                        help="semilla para reproducir la partida (por defecto 7)")
    parser.add_argument("--juego", default="mitos_del_sur", help="id del juego")
    parser.add_argument("--salida", default="docs/partida_demo_vk.txt",
                        help="archivo de salida (texto plano)")
    args = parser.parse_args()

    texto, disparos = generar(args.semilla, args.juego)
    ruta = Path(args.salida)
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(texto, encoding="utf-8")
    total = sum(disparos.values())
    print(f"Partida escrita en {ruta} — {total} efectos extraídos dispararon "
          f"({len(disparos)} tipos distintos).")


if __name__ == "__main__":
    main()
