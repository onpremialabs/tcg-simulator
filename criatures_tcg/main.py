"""Punto de entrada de consola: menú principal del juego.

Los mazos se arman con la colección importada desde la interfaz gráfica
(`python -m criatures_tcg --gui` → Construir mazos). La consola usa esos mazos
guardados en `mazos.json`.
"""

from __future__ import annotations

from .coleccion import Coleccion
from .controladores import ControladorHumano, ControladorIA
from .jugador import Jugador
from .mazos import GestorMazos, validar
from .motor import Motor

BANNER = r"""
  ╔══════════════════════════════════════════╗
  ║   CRIATURES TCG — Mitos del Sur          ║
  ║   Cartas y leyendas de Chile             ║
  ╚══════════════════════════════════════════╝
"""


def _elegir_mazo(gestor: GestorMazos, coleccion: Coleccion, titulo: str) -> str | None:
    """Pide al usuario un mazo válido de mazos.json. None si no hay ninguno."""
    nombres = gestor.nombres()
    if not nombres:
        print("No hay mazos. Crea uno en la interfaz gráfica: "
              "python -m criatures_tcg --gui")
        return None
    print(f"\n{titulo}")
    for i, nombre in enumerate(nombres, start=1):
        valido, _ = validar(gestor.mazos[nombre], coleccion)
        marca = "" if valido else "  [incompleto]"
        print(f"  {i}. {nombre}{marca}")
    entrada = input("> ").strip()
    if entrada.isdigit() and 1 <= int(entrada) <= len(nombres):
        return nombres[int(entrada) - 1]
    return nombres[0]


def jugar_partida() -> None:
    gestor, coleccion = GestorMazos(), Coleccion()
    nombre = _elegir_mazo(gestor, coleccion, "Elige tu mazo:")
    if nombre is None:
        return
    humano = Jugador("Tú", gestor.construir_mazo(nombre, coleccion), ControladorHumano())
    maquina = Jugador("La Máquina", gestor.construir_mazo(nombre, coleccion), ControladorIA())
    motor = Motor(humano, maquina)
    ganador = motor.jugar_partida()
    if ganador is None:
        print("La partida terminó sin ganador.")
        return
    print("\n¡Victoria!" if ganador is humano else "\nDerrota.")


def jugar_duelo_local() -> None:
    print("\nDuelo local: dos jugadores en la misma consola (juego limpio: "
          "no mires la mano del rival).")
    gestor, coleccion = GestorMazos(), Coleccion()
    n1 = _elegir_mazo(gestor, coleccion, "Mazo del Jugador 1:")
    if n1 is None:
        return
    n2 = _elegir_mazo(gestor, coleccion, "Mazo del Jugador 2:") or n1
    j1 = Jugador("Jugador 1", gestor.construir_mazo(n1, coleccion), ControladorHumano())
    j2 = Jugador("Jugador 2", gestor.construir_mazo(n2, coleccion), ControladorHumano())
    motor = Motor(j1, j2)
    ganador = motor.jugar_partida()
    if ganador is None:
        print("La partida terminó sin ganador.")


def main() -> None:
    print(BANNER)
    while True:
        print("\n1. Jugar partida contra la IA")
        print("2. Duelo local (2 jugadores)")
        print("3. Salir")
        eleccion = input("> ").strip()
        if eleccion == "1":
            jugar_partida()
        elif eleccion == "2":
            jugar_duelo_local()
        elif eleccion == "3":
            print("¡Hasta la próxima, viajero!")
            return


if __name__ == "__main__":
    main()
