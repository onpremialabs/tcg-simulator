"""Punto de entrada de consola: menú principal del juego.

Los mazos se arman con la colección importada desde la interfaz gráfica
(`python -m criatures_tcg --gui` → Construir mazos). La consola usa esos mazos
guardados en `mazos.json`.
"""

from __future__ import annotations

from .controladores import ControladorHumano, ControladorIA
from .definicion_juego import RegistroJuegos
from .jugador import Jugador
from .mazos import validar
from .motor import Motor
from .sesion import ContextoJuego

BANNER = r"""
  ╔══════════════════════════════════════════╗
  ║   MOTOR TCG — Criatures                   ║
  ║   Crea y juega tus propios juegos         ║
  ╚══════════════════════════════════════════╝
"""


def elegir_juego(registro: RegistroJuegos) -> ContextoJuego:
    """Elige el juego a jugar. Si solo hay uno, entra directo."""
    for error in registro.errores:
        print(f"  [aviso] {error}")
    ids = registro.nombres()
    if len(ids) == 1:
        return ContextoJuego(registro.obtener(ids[0]))
    print("\nElige el juego:")
    for i, id_juego in enumerate(ids, start=1):
        d = registro.obtener(id_juego)
        print(f"  {i}. {d.nombre} — {d.descripcion[:60]}")
    entrada = input("> ").strip()
    indice = int(entrada) - 1 if entrada.isdigit() and 1 <= int(entrada) <= len(ids) else 0
    return ContextoJuego(registro.obtener(ids[indice]))


def _elegir_mazo(contexto: ContextoJuego, titulo: str) -> str | None:
    """Pide al usuario un mazo válido del juego activo. None si no hay ninguno."""
    gestor, coleccion, definicion = (contexto.gestor_mazos, contexto.coleccion,
                                     contexto.definicion)
    nombres = gestor.nombres()
    if not nombres:
        print("No hay mazos. Crea uno en la interfaz gráfica: "
              "python -m criatures_tcg --gui")
        return None
    print(f"\n{titulo}")
    for i, nombre in enumerate(nombres, start=1):
        valido, _ = validar(gestor.mazos[nombre], coleccion, definicion)
        marca = "" if valido else "  [incompleto]"
        print(f"  {i}. {nombre}{marca}")
    entrada = input("> ").strip()
    if entrada.isdigit() and 1 <= int(entrada) <= len(nombres):
        return nombres[int(entrada) - 1]
    return nombres[0]


def jugar_partida(contexto: ContextoJuego) -> None:
    coleccion, definicion = contexto.coleccion, contexto.definicion
    nombre = _elegir_mazo(contexto, "Elige tu mazo:")
    if nombre is None:
        return
    humano = Jugador("Tú", contexto.gestor_mazos.construir_mazo(nombre, coleccion),
                     ControladorHumano(), definicion=definicion)
    maquina = Jugador("La Máquina", contexto.gestor_mazos.construir_mazo(nombre, coleccion),
                      ControladorIA(), definicion=definicion)
    motor = Motor(humano, maquina, definicion=definicion)
    ganador = motor.jugar_partida()
    if ganador is None:
        print("La partida terminó sin ganador.")
        return
    print("\n¡Victoria!" if ganador is humano else "\nDerrota.")


def jugar_duelo_local(contexto: ContextoJuego) -> None:
    print("\nDuelo local: dos jugadores en la misma consola (juego limpio: "
          "no mires la mano del rival).")
    coleccion, definicion = contexto.coleccion, contexto.definicion
    n1 = _elegir_mazo(contexto, "Mazo del Jugador 1:")
    if n1 is None:
        return
    n2 = _elegir_mazo(contexto, "Mazo del Jugador 2:") or n1
    j1 = Jugador("Jugador 1", contexto.gestor_mazos.construir_mazo(n1, coleccion),
                 ControladorHumano(), definicion=definicion)
    j2 = Jugador("Jugador 2", contexto.gestor_mazos.construir_mazo(n2, coleccion),
                 ControladorHumano(), definicion=definicion)
    motor = Motor(j1, j2, definicion=definicion)
    ganador = motor.jugar_partida()
    if ganador is None:
        print("La partida terminó sin ganador.")


def main() -> None:
    print(BANNER)
    contexto = elegir_juego(RegistroJuegos())
    print(f"\nJuego activo: {contexto.definicion.nombre}")
    while True:
        print("\n1. Jugar partida contra la IA")
        print("2. Duelo local (2 jugadores)")
        print("3. Salir")
        eleccion = input("> ").strip()
        if eleccion == "1":
            jugar_partida(contexto)
        elif eleccion == "2":
            jugar_duelo_local(contexto)
        elif eleccion == "3":
            print("¡Hasta la próxima, viajero!")
            return


if __name__ == "__main__":
    main()
