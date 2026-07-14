"""Controladores: deciden las acciones de un jugador (humano por consola o IA)."""

from __future__ import annotations

from .cartas import Aliado, Carta, TIPO_ALIADO, TIPO_ORO


# --- IA ------------------------------------------------------------------------

class ControladorIA:
    """Rival con heurísticas simples: desarrolla mesa, remata y bloquea con juicio."""

    def elegir_oro(self, motor, jugador, oros: list[Carta]) -> Carta | None:
        return oros[0]

    def fase_principal(self, motor, jugador) -> None:
        while True:
            jugables = [
                c for c in jugador.mano
                if c.tipo != TIPO_ORO and motor.puede_pagar(jugador, c) and self._vale_la_pena(motor, jugador, c)
            ]
            if not jugables:
                return
            # Juega primero la carta más cara que pueda pagar.
            carta = max(jugables, key=lambda c: jugador.coste_de(c))
            if not motor.jugar_carta(jugador, carta):
                return

    def _vale_la_pena(self, motor, jugador, carta: Carta) -> bool:
        rival = motor.rival(jugador)
        if carta.tipo == TIPO_ALIADO:
            return True
        for habilidad in carta.habilidades:
            if habilidad.objetivo == "aliado_rival" and not rival.aliados:
                return False
            if habilidad.objetivo == "aliado_propio" and not jugador.aliados:
                return False
        return True

    def elegir_aliado(self, motor, jugador, candidatos: list[Aliado], habilidad) -> Aliado:
        if habilidad.objetivo == "aliado_rival":
            rival = motor.rival(jugador)
            return max(candidatos, key=lambda a: motor.fuerza_efectiva(rival, a))
        return max(candidatos, key=lambda a: motor.fuerza_efectiva(jugador, a))

    def elegir_atacantes(self, motor, jugador, disponibles: list[Aliado]) -> list[Aliado]:
        rival = motor.rival(jugador)
        defensa_maxima = max(
            (motor.fuerza_efectiva(rival, a) for a in rival.aliados if not a.agotado),
            default=0,
        )
        ofensiva_total = sum(motor.fuerza_efectiva(jugador, a) for a in disponibles)
        if ofensiva_total >= rival.castillo:
            return disponibles  # ataque total en busca del remate
        # Ataca con quienes no mueran gratis contra el mejor bloqueador.
        return [
            a for a in disponibles
            if a.imbloqueable or motor.fuerza_efectiva(jugador, a) >= defensa_maxima
        ]

    def elegir_bloqueos(self, motor, jugador, atacantes: list[Aliado], libres: list[Aliado]) -> dict:
        atacante_dueno = motor.rival(jugador)
        bloqueos: dict = {}
        disponibles = list(libres)
        dano_entrante = sum(motor.fuerza_efectiva(atacante_dueno, a) for a in atacantes)
        peligro_letal = dano_entrante >= jugador.castillo

        for atacante in sorted(atacantes, key=lambda a: -motor.fuerza_efectiva(atacante_dueno, a)):
            if not disponibles:
                break
            fuerza_atacante = motor.fuerza_efectiva(atacante_dueno, atacante)
            # Preferir un bloqueador que mate al atacante y sobreviva.
            ideales = [b for b in disponibles if motor.fuerza_efectiva(jugador, b) > fuerza_atacante]
            parejos = [b for b in disponibles if motor.fuerza_efectiva(jugador, b) == fuerza_atacante]
            if ideales:
                elegido = min(ideales, key=lambda b: motor.fuerza_efectiva(jugador, b))
            elif parejos:
                elegido = parejos[0]
            elif peligro_letal:
                elegido = min(disponibles, key=lambda b: motor.fuerza_efectiva(jugador, b))
            else:
                continue
            bloqueos[id(atacante)] = elegido
            disponibles.remove(elegido)
        return bloqueos


# --- Humano ------------------------------------------------------------------------

class ControladorHumano:
    """Pide las decisiones por consola."""

    def _elegir_de_lista(self, opciones: list, titulo: str, permitir_pasar: bool = True):
        print(f"\n{titulo}")
        for i, opcion in enumerate(opciones, start=1):
            print(f"  {i}. {opcion}")
        if permitir_pasar:
            print("  0. Pasar")
        while True:
            entrada = input("> ").strip()
            if entrada == "0" and permitir_pasar:
                return None
            if entrada.isdigit() and 1 <= int(entrada) <= len(opciones):
                return opciones[int(entrada) - 1]
            print("Opción inválida.")

    def _mostrar_estado(self, motor, jugador) -> None:
        rival = motor.rival(jugador)
        print(f"\n--- [{jugador.nombre}] Tu castillo: {jugador.castillo} | "
              f"Castillo rival: {rival.castillo} ---")
        print(f"Oro disponible: {jugador.oro_disponible}/{jugador.oros_en_juego}")
        if jugador.aliados:
            print("Tus aliados: " + ", ".join(str(a) for a in jugador.aliados))
        if rival.aliados:
            print("Aliados rivales: " + ", ".join(str(a) for a in rival.aliados))

    def elegir_oro(self, motor, jugador, oros: list[Carta]) -> Carta | None:
        respuesta = input(f"\n[{jugador.nombre}] Tienes {len(oros)} oro(s) en mano. "
                          "¿Bajar uno? (s/n) > ").strip().lower()
        return oros[0] if respuesta in ("s", "si", "sí", "y", "") else None

    def fase_principal(self, motor, jugador) -> None:
        while True:
            self._mostrar_estado(motor, jugador)
            jugables = [c for c in jugador.mano if c.tipo != TIPO_ORO]
            if not jugables:
                print("No tienes cartas jugables en mano.")
                return
            opciones = [
                f"{c} — {c.descripcion}" + ("" if motor.puede_pagar(jugador, c) else " [SIN ORO]")
                for c in jugables
            ]
            eleccion = self._elegir_de_lista(opciones, "Fase principal — ¿qué carta juegas?")
            if eleccion is None:
                return
            carta = jugables[opciones.index(eleccion)]
            if not motor.jugar_carta(jugador, carta):
                print("No puedes pagar esa carta.")

    def elegir_aliado(self, motor, jugador, candidatos: list[Aliado], habilidad) -> Aliado | None:
        eleccion = self._elegir_de_lista(
            [str(a) for a in candidatos],
            f"Elige objetivo para '{habilidad.nombre}' ({habilidad.descripcion})",
            permitir_pasar=False,
        )
        return candidatos[[str(a) for a in candidatos].index(eleccion)]

    def elegir_atacantes(self, motor, jugador, disponibles: list[Aliado]) -> list[Aliado]:
        atacantes: list[Aliado] = []
        restantes = list(disponibles)
        while restantes:
            eleccion = self._elegir_de_lista(
                [str(a) for a in restantes],
                "Fase de ataque — elige un atacante (0 para terminar):",
            )
            if eleccion is None:
                break
            aliado = restantes[[str(a) for a in restantes].index(eleccion)]
            atacantes.append(aliado)
            restantes.remove(aliado)
        return atacantes

    def elegir_bloqueos(self, motor, jugador, atacantes: list[Aliado], libres: list[Aliado]) -> dict:
        bloqueos: dict = {}
        disponibles = list(libres)
        atacante_dueno = motor.rival(jugador)
        print(f"\n¡{atacante_dueno.nombre} te ataca! Tu castillo: {jugador.castillo}")
        for atacante in atacantes:
            if not disponibles:
                break
            fuerza = motor.fuerza_efectiva(atacante_dueno, atacante)
            eleccion = self._elegir_de_lista(
                [str(b) for b in disponibles],
                f"¿Con quién bloqueas a {atacante.nombre} (F{fuerza})? (0 para no bloquear)",
            )
            if eleccion is None:
                continue
            bloqueador = disponibles[[str(b) for b in disponibles].index(eleccion)]
            bloqueos[id(atacante)] = bloqueador
            disponibles.remove(bloqueador)
        return bloqueos
