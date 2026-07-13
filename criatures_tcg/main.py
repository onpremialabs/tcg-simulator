"""Punto de entrada: menú principal del juego."""

from __future__ import annotations

from .arbol_habilidades import ARBOL, Perfil
from .controladores import ControladorHumano, ControladorIA
from .datos_cartas import crear_mazo_basico
from .jugador import Jugador
from .motor import Motor

RUTA_PERFIL = "perfil.json"

BANNER = r"""
  ╔══════════════════════════════════════════╗
  ║   CRIATURES TCG — Mitos del Sur          ║
  ║   Cartas y leyendas de Chile             ║
  ╚══════════════════════════════════════════╝
"""


def jugar_partida(perfil: Perfil) -> None:
    humano = Jugador("Tú", crear_mazo_basico(), ControladorHumano(), bonos=perfil.bonos_totales())
    maquina = Jugador("La Máquina", crear_mazo_basico(), ControladorIA())
    motor = Motor(humano, maquina)
    ganador = motor.jugar_partida()
    if ganador is None:
        print("La partida terminó sin ganador.")
        return
    victoria = ganador is humano
    puntos = perfil.registrar_resultado(victoria)
    perfil.guardar(RUTA_PERFIL)
    resultado = "¡Victoria!" if victoria else "Derrota."
    print(f"\n{resultado} Ganas {puntos} punto(s) de habilidad (total: {perfil.puntos}).")


def mostrar_arbol(perfil: Perfil) -> None:
    print(f"\nPuntos de habilidad: {perfil.puntos} | "
          f"Victorias: {perfil.victorias} | Derrotas: {perfil.derrotas}")
    ramas: dict[str, list] = {}
    for nodo in ARBOL.values():
        ramas.setdefault(nodo.rama, []).append(nodo)
    indice = []
    for rama, nodos in ramas.items():
        print(f"\n── Rama {rama} ──")
        for nodo in nodos:
            indice.append(nodo)
            estado = "✅" if nodo.id in perfil.nodos_desbloqueados else f"({nodo.coste} pts)"
            requisito = f" [requiere: {ARBOL[nodo.requisito].nombre}]" if nodo.requisito else ""
            print(f"  {len(indice)}. {estado} {nodo.nombre}: {nodo.descripcion}{requisito}")
    entrada = input("\nNúmero del nodo a desbloquear (Enter para volver) > ").strip()
    if entrada.isdigit() and 1 <= int(entrada) <= len(indice):
        exito, mensaje = perfil.desbloquear(indice[int(entrada) - 1].id)
        print(mensaje)
        if exito:
            perfil.guardar(RUTA_PERFIL)


def mostrar_cartas() -> None:
    print("\n── Cartas del mazo básico ──")
    vistas = set()
    for carta in crear_mazo_basico():
        if carta.nombre in vistas:
            continue
        vistas.add(carta.nombre)
        print(f"  • {carta} — {carta.descripcion}")


def main() -> None:
    print(BANNER)
    perfil = Perfil.cargar(RUTA_PERFIL)
    while True:
        print("\n1. Jugar partida contra la IA")
        print("2. Árbol de habilidades")
        print("3. Ver cartas")
        print("4. Salir")
        eleccion = input("> ").strip()
        if eleccion == "1":
            jugar_partida(perfil)
        elif eleccion == "2":
            mostrar_arbol(perfil)
        elif eleccion == "3":
            mostrar_cartas()
        elif eleccion == "4":
            print("¡Hasta la próxima, viajero!")
            return


if __name__ == "__main__":
    main()
