"""Controladores: deciden las acciones de un jugador (humano por consola o IA)."""

from __future__ import annotations

from .cartas import Aliado, Carta, TIPO_ALIADO, TIPO_ARMA, TIPO_ORO, TIPO_TOTEM
from .habilidades import (OBJ_ALIADO_PROPIO, OBJ_ALIADO_RIVAL,
                          OBJ_PERMANENTE_RIVAL, coste_activada)


# --- IA ------------------------------------------------------------------------

class ControladorIA:
    """Rival con heurísticas simples: desarrolla mesa, remata y bloquea con juicio."""

    def decidir_mulligan(self, motor, jugador) -> bool:
        # Cambia la mano si no tiene Oros (máximo dos veces).
        oros = sum(1 for c in jugador.mano if c.tipo == TIPO_ORO)
        return oros == 0 and len(jugador.mano) > 6

    def elegir_oro(self, motor, jugador, oros: list[Carta]) -> Carta | None:
        return oros[0]

    def elegir_descarte(self, motor, jugador) -> Carta:
        # Descarta la carta más cara (la más difícil de jugar pronto).
        return max(jugador.mano, key=lambda c: c.coste)

    def elegir_talisman_guerra(self, motor, jugador, jugables: list[Carta]) -> Carta | None:
        # En la Guerra de Talismanes juega lo que tenga sentido en combate.
        for carta in jugables:
            if self._vale_la_pena(motor, jugador, carta):
                return carta
        return None

    def decidir_anulacion(self, motor, jugador, carta_rival, anulaciones: list[Carta]) -> Carta | None:
        # Anula solo amenazas reales: cartas caras o aliados grandes.
        return anulaciones[0] if self._es_amenaza(carta_rival) else None

    def decidir_cancelacion(self, motor, jugador, carta_rival, cancelaciones: list[Carta]) -> Carta | None:
        # Cancela los efectos de permanentes amenazantes al entrar: cartas
        # caras, aliados grandes o cualquier Tótem con bono continuo.
        amenaza = self._es_amenaza(carta_rival) or (
            carta_rival.tipo == TIPO_TOTEM and getattr(carta_rival, "bono_continuo", None))
        return cancelaciones[0] if amenaza else None

    def _es_amenaza(self, carta: Carta) -> bool:
        return carta.coste >= 4 or (
            isinstance(carta, Aliado) and carta.fuerza_base_total >= 4)

    def elegir_relampago(self, motor, jugador, jugables: list[tuple[Carta, str]]):
        # Guarda los relámpagos para el momento oportuno: en la parte temprana
        # de su propio turno pasa (la fase principal ya los juega con
        # presupuesto); en el combate o en el turno rival responde con lo que
        # sea útil, porque esos Oros vuelven en su próxima Agrupación.
        if motor.jugador_activo is jugador and motor.fase_actual in (
                None, "Agrupación", "Vigilia"):
            return None
        for carta, zona in jugables:
            if self._vale_la_pena(motor, jugador, carta):
                return (carta, zona)
        return None

    def elegir_activada(self, motor, jugador, activadas):
        # Dispara la primera habilidad activada que haga algo en el estado
        # actual y cuyo coste no le impida seguir jugando su mano.
        for fuente, habilidad in activadas:
            if not self._habilidad_util(motor, jugador, habilidad):
                continue
            if not self._oro_disponible_para(motor, jugador, coste_activada(habilidad)):
                continue
            return (fuente, habilidad)
        return None

    def _oro_disponible_para(self, motor, jugador, coste: int) -> bool:
        # En el turno rival (o pasada la Vigilia propia) el gasto es gratis a la
        # larga: los Oros pagados vuelven a la Reserva en la próxima Agrupación.
        if motor.jugador_activo is not jugador or motor.fase_actual not in (
                None, "Agrupación", "Vigilia"):
            return True
        pendientes = [jugador.coste_de(c) for c in jugador.mano if c.tipo != TIPO_ORO]
        if not pendientes:
            return True
        return len(jugador.reserva_oro) - coste >= min(pendientes)

    def fase_principal(self, motor, jugador) -> None:
        while True:
            opciones = [
                (c, "mano") for c in jugador.mano
                if c.tipo != TIPO_ORO and motor.puede_pagar(jugador, c)
                and self._vale_la_pena(motor, jugador, c)
            ]
            # También cartas jugables desde otras zonas (exhumar/retorno).
            opciones += [(c, z) for c, z in motor.zonas_jugables(jugador)
                         if self._vale_la_pena(motor, jugador, c)]
            if not opciones:
                return
            # Juega primero la carta más cara que pueda pagar.
            carta, zona = max(opciones, key=lambda cz: jugador.coste_de(cz[0]))
            if not motor.jugar_carta(jugador, carta, zona_origen=zona):
                return

    def _vale_la_pena(self, motor, jugador, carta: Carta) -> bool:
        if carta.tipo == TIPO_ALIADO:
            return True
        if carta.tipo == TIPO_ARMA:
            return bool(jugador.aliados)
        if not carta.habilidades:
            return True  # tótems y cartas sin habilidad: su valor es continuo
        # Con que UNA habilidad logre algo en el estado actual, la carta sirve.
        return any(self._habilidad_util(motor, jugador, h) for h in carta.habilidades)

    def _habilidad_util(self, motor, jugador, habilidad) -> bool:
        """¿El efecto lograría algo en el estado actual de la partida?

        Razona sobre la etiqueta y magnitud que las fábricas de
        `habilidades.py` adjuntan a cada efecto, sin ejecutarlo.
        """
        rival = motor.rival(jugador)
        objetivos_rivales = [a for a in rival.aliados if not a.tiene("inmunidad")]
        if habilidad.objetivo == OBJ_ALIADO_RIVAL and not objetivos_rivales:
            return False
        if habilidad.objetivo == OBJ_ALIADO_PROPIO and not jugador.aliados:
            return False
        etiqueta = getattr(habilidad.efecto, "etiqueta", None)
        magnitud = getattr(habilidad.efecto, "magnitud", 0)
        if habilidad.objetivo == OBJ_PERMANENTE_RIVAL or etiqueta == "cancelar":
            # Cancelar solo sirve contra permanentes con efectos aún activos.
            return any(
                not c.cancelada and not c.tiene("inmunidad")
                and (c.habilidades or c.palabras_clave
                     or getattr(c, "bono_continuo", None)
                     or getattr(c, "imbloqueable", False))
                for c in rival.aliados + rival.linea_apoyo)
        if etiqueta == "recuperar":
            return bool(jugador.cementerio)
        if etiqueta == "robar":
            # Robar sale del propio Castillo: al límite, robar acerca la derrota.
            return len(jugador.castillo) > magnitud + 1
        if etiqueta == "descartar_rival":
            return bool(rival.mano)
        if etiqueta in ("destruir_debil", "remover_debil", "desterrar_debil"):
            return any(motor.fuerza_efectiva(rival, a) <= magnitud
                       for a in objetivos_rivales)
        if etiqueta in ("destruir_objetivo", "desterrar_objetivo",
                        "rebote", "robar_control"):
            # Efectos de objetivo sin tope: sirven con cualquier aliado rival.
            return bool(objetivos_rivales)
        if etiqueta == "impedir_bloqueos":
            return bool(rival.linea_defensa)
        if etiqueta == "agrupar":
            return bool(jugador.oro_pagado)  # solo sirve si hay Oro que agrupar
        if etiqueta == "buscar":
            return bool(jugador.castillo)  # algo que buscar en el Castillo
        # 'remover_castillo' y demás efectos sin objetivo: siempre útiles.
        return True

    def elegir_del_castillo(self, motor, jugador, candidatos: list, descripcion: str):
        """Busca la carta más valiosa: el Aliado más fuerte si hay, o la más
        cara (que abre más jugadas)."""
        aliados = [c for c in candidatos if c.tipo == TIPO_ALIADO]
        if aliados:
            return max(aliados, key=lambda c: c.fuerza_base_total)
        return max(candidatos, key=lambda c: c.coste)

    def elegir_aliado(self, motor, jugador, candidatos: list, habilidad):
        # Los candidatos pueden incluir Tótems (objetivo permanente_rival).
        if habilidad.objetivo in (OBJ_ALIADO_RIVAL, OBJ_PERMANENTE_RIVAL):
            dueno = motor.rival(jugador)
        else:
            dueno = jugador
        return max(candidatos, key=lambda c: self._valor_objetivo(motor, dueno, c))

    def _valor_objetivo(self, motor, dueno, carta) -> int:
        if isinstance(carta, Aliado):
            return motor.fuerza_efectiva(dueno, carta)
        bono = getattr(carta, "bono_continuo", None) or {}
        return 2 * bono.get("fuerza_aliados", 0) + len(carta.habilidades)

    def elegir_atacantes(self, motor, jugador, disponibles: list[Aliado]) -> list[Aliado]:
        rival = motor.rival(jugador)
        defensa_maxima = max(
            (motor.fuerza_efectiva(rival, a) for a in rival.linea_defensa),
            default=0,
        )
        ofensiva_total = sum(motor.fuerza_efectiva(jugador, a) for a in disponibles)
        if ofensiva_total >= len(rival.castillo):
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
        peligro_letal = dano_entrante >= len(jugador.castillo)

        for atacante in sorted(atacantes, key=lambda a: -motor.fuerza_efectiva(atacante_dueno, a)):
            if not disponibles:
                break
            fuerza_atacante = motor.fuerza_efectiva(atacante_dueno, atacante)
            # Preferir un bloqueador que mate al atacante y sobreviva.
            ideales = [b for b in disponibles if motor.fuerza_efectiva(jugador, b) > fuerza_atacante]
            parejos = [b for b in disponibles if motor.fuerza_efectiva(jugador, b) == fuerza_atacante]
            absorbentes = [b for b in disponibles if b.tiene("absorcion")]
            if ideales:
                elegido = min(ideales, key=lambda b: motor.fuerza_efectiva(jugador, b))
            elif parejos:
                elegido = parejos[0]
            elif absorbentes and (peligro_letal or fuerza_atacante >= 4):
                # Bloqueo de sacrificio: el absorbente muere, pero su Absorción
                # evita que el golpe grande se filtre al Castillo.
                elegido = min(absorbentes, key=lambda b: motor.fuerza_efectiva(jugador, b))
            elif peligro_letal:
                elegido = max(disponibles, key=lambda b: motor.fuerza_efectiva(jugador, b))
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
        print(f"\n--- [{jugador.nombre}] Castillo: {len(jugador.castillo)} cartas | "
              f"Castillo rival: {len(rival.castillo)} ---")
        print(f"Oro: {len(jugador.reserva_oro)} en reserva, {len(jugador.oro_pagado)} pagado")
        print(f"Zonas: cementerio {len(jugador.cementerio)} | remoción {len(jugador.remocion)} | "
              f"destierro {len(jugador.destierro)} (rival: {len(rival.cementerio)}/"
              f"{len(rival.remocion)}/{len(rival.destierro)})")
        if jugador.linea_defensa:
            print("Tu defensa: " + ", ".join(str(a) for a in jugador.linea_defensa))
        if jugador.linea_ataque:
            print("Tu ataque: " + ", ".join(str(a) for a in jugador.linea_ataque))
        if jugador.linea_apoyo:
            print("Tus tótems: " + ", ".join(t.nombre for t in jugador.linea_apoyo))
        if rival.aliados:
            print("Aliados rivales: " + ", ".join(str(a) for a in rival.aliados))
        if rival.linea_apoyo:
            print("Tótems rivales: " + ", ".join(t.nombre for t in rival.linea_apoyo))

    def decidir_mulligan(self, motor, jugador) -> bool:
        print(f"\n[{jugador.nombre}] Tu mano inicial:")
        for carta in jugador.mano:
            print(f"  • {carta}")
        respuesta = input("¿Mulligan? Devuelves la mano y robas una carta menos (s/n) > ")
        return respuesta.strip().lower() in ("s", "si", "sí", "y")

    def elegir_oro(self, motor, jugador, oros: list[Carta]) -> Carta | None:
        respuesta = input(f"\n[{jugador.nombre}] Tienes {len(oros)} Oro(s) en mano. "
                          "¿Poner uno en tu Reserva? Debe ser tu primera carta de la fase (s/n) > "
                          ).strip().lower()
        return oros[0] if respuesta in ("s", "si", "sí", "y", "") else None

    def elegir_talisman_guerra(self, motor, jugador, jugables: list[Carta]) -> Carta | None:
        opciones = [f"{c} — {c.descripcion}" for c in jugables]
        eleccion = self._elegir_de_lista(
            opciones, f"[{jugador.nombre}] Guerra de Talismanes: ¿juegas uno? (0 = pasar)")
        if eleccion is None:
            return None
        return jugables[opciones.index(eleccion)]

    def decidir_anulacion(self, motor, jugador, carta_rival, anulaciones: list[Carta]) -> Carta | None:
        respuesta = input(f"\n[{jugador.nombre}] El rival juega {carta_rival}. "
                          f"¿Responder con {anulaciones[0].nombre} para Anularla? (s/n) > ")
        return anulaciones[0] if respuesta.strip().lower() in ("s", "si", "sí", "y") else None

    def decidir_cancelacion(self, motor, jugador, carta_rival, cancelaciones: list[Carta]) -> Carta | None:
        respuesta = input(f"\n[{jugador.nombre}] Entra en juego {carta_rival}. "
                          f"¿Responder con {cancelaciones[0].nombre} para Cancelar "
                          "sus efectos? (s/n) > ")
        return cancelaciones[0] if respuesta.strip().lower() in ("s", "si", "sí", "y") else None

    def elegir_relampago(self, motor, jugador, jugables: list[tuple[Carta, str]]):
        opciones = [f"{c} (desde {z}) — {c.descripcion}" for c, z in jugables]
        eleccion = self._elegir_de_lista(
            opciones,
            f"[{jugador.nombre}] Prioridad: ¿juegas una carta Relámpago? (0 = pasar)")
        if eleccion is None:
            return None
        return jugables[opciones.index(eleccion)]

    def elegir_activada(self, motor, jugador, activadas):
        opciones = [f"{fuente.nombre}: {hab.nombre} — {hab.descripcion}"
                    for fuente, hab in activadas]
        eleccion = self._elegir_de_lista(
            opciones,
            f"[{jugador.nombre}] Prioridad: ¿activas una habilidad? (0 = pasar)")
        if eleccion is None:
            return None
        return activadas[opciones.index(eleccion)]

    def elegir_descarte(self, motor, jugador) -> Carta:
        eleccion = self._elegir_de_lista(
            [str(c) for c in jugador.mano],
            f"[{jugador.nombre}] Límite de mano (8): elige una carta para descartar",
            permitir_pasar=False,
        )
        return jugador.mano[[str(c) for c in jugador.mano].index(eleccion)]

    def fase_principal(self, motor, jugador) -> None:
        while True:
            self._mostrar_estado(motor, jugador)
            jugables = [(c, "mano") for c in jugador.mano if c.tipo != TIPO_ORO]
            # Cartas jugables desde otras zonas (exhumar desde Cementerio,
            # retorno desde Destierro).
            jugables += list(motor.zonas_jugables(jugador))
            if not jugables:
                print("No tienes cartas jugables.")
                return
            opciones = [
                f"{c}" + ("" if z == "mano" else f" (desde {z})") + f" — {c.descripcion}"
                + ("" if motor.puede_pagar(jugador, c) else " [SIN ORO]")
                for c, z in jugables
            ]
            eleccion = self._elegir_de_lista(opciones, "Vigilia — ¿qué carta juegas?")
            if eleccion is None:
                return
            carta, zona = jugables[opciones.index(eleccion)]
            if not motor.jugar_carta(jugador, carta, zona_origen=zona):
                print("No puedes jugar esa carta (oro insuficiente o sin portador).")

    def elegir_aliado(self, motor, jugador, candidatos: list[Aliado], habilidad) -> Aliado | None:
        eleccion = self._elegir_de_lista(
            [str(a) for a in candidatos],
            f"Elige objetivo para '{habilidad.nombre}' ({habilidad.descripcion})",
            permitir_pasar=False,
        )
        return candidatos[[str(a) for a in candidatos].index(eleccion)]

    def elegir_del_castillo(self, motor, jugador, candidatos: list, descripcion: str):
        eleccion = self._elegir_de_lista(
            [str(c) for c in candidatos], descripcion, permitir_pasar=False)
        return candidatos[[str(c) for c in candidatos].index(eleccion)]

    def elegir_atacantes(self, motor, jugador, disponibles: list[Aliado]) -> list[Aliado]:
        atacantes: list[Aliado] = []
        restantes = list(disponibles)
        while restantes:
            eleccion = self._elegir_de_lista(
                [str(a) for a in restantes],
                "Batalla — elige un atacante; pasará a tu Línea de Ataque (0 para terminar):",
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
        print(f"\n¡{atacante_dueno.nombre} te ataca! Tu castillo: {len(jugador.castillo)} cartas")
        for atacante in atacantes:
            if not disponibles:
                break
            fuerza = motor.fuerza_efectiva(atacante_dueno, atacante)
            eleccion = self._elegir_de_lista(
                [str(b) for b in disponibles],
                f"¿Con quién bloqueas a {atacante.nombre} (F{fuerza})? "
                "Si tu bloqueador es más débil, la diferencia daña tu castillo (0 = no bloquear)",
            )
            if eleccion is None:
                continue
            bloqueador = disponibles[[str(b) for b in disponibles].index(eleccion)]
            bloqueos[id(atacante)] = bloqueador
            disponibles.remove(bloqueador)
        return bloqueos
