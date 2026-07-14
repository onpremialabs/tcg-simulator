"""Motor de la partida: fases de turno, combate y resolución de habilidades.

Estructura de un turno (inspirada en Mitos y Leyendas):
  1. Agrupación: los aliados se enderezan y pierden el mareo de invocación.
  2. Vigilia:    el jugador activo roba 1 carta.
  3. Oro:        puede bajar 1 carta de oro de su mano.
  4. Principal:  juega aliados, talismanes y armas pagando oro.
  5. Ataque:     declara atacantes; el rival asigna bloqueadores.
  6. Final:      efectos de fin de turno.

Se gana reduciendo el castillo rival a 0 o cuando el rival intenta
robar con el mazo vacío.
"""

from __future__ import annotations

import random

from .cartas import Aliado, Carta, TIPO_ALIADO, TIPO_ARMA, TIPO_ORO, TIPO_TALISMAN
from .habilidades import AL_ATACAR, AL_ENTRAR, AL_JUGAR, AL_MORIR, OBJ_ALIADO_PROPIO, OBJ_ALIADO_RIVAL
from .jugador import Jugador

LIMITE_TURNOS = 200  # tope de seguridad para evitar partidas infinitas


class Motor:
    def __init__(self, jugador1: Jugador, jugador2: Jugador, silencioso: bool = False,
                 al_registrar=None):
        self.jugadores = [jugador1, jugador2]
        self.silencioso = silencioso
        self.al_registrar = al_registrar  # callback opcional para interfaces gráficas
        self.turno_numero = 0
        self.sin_bloqueos_de: Jugador | None = None
        self.ganador: Jugador | None = None

    # --- Utilidades -----------------------------------------------------------

    def log(self, mensaje: str) -> None:
        if self.al_registrar is not None:
            self.al_registrar(mensaje)
        elif not self.silencioso:
            print(mensaje)

    def rival(self, jugador: Jugador) -> Jugador:
        return self.jugadores[1] if jugador is self.jugadores[0] else self.jugadores[0]

    def fuerza_efectiva(self, dueno: Jugador, aliado: Aliado) -> int:
        return max(0, aliado.fuerza_base_total + dueno.bonos.get("fuerza_aliados", 0))

    # --- Acciones básicas -------------------------------------------------------

    def dana_castillo(self, jugador: Jugador, cantidad: int) -> None:
        jugador.castillo -= cantidad
        self.log(f"  💥 El castillo de {jugador.nombre} recibe {cantidad} de daño ({max(0, jugador.castillo)} restante).")

    def cura_castillo(self, jugador: Jugador, cantidad: int) -> None:
        curado = min(cantidad, jugador.castillo_maximo - jugador.castillo)
        if curado > 0:
            jugador.castillo += curado
            self.log(f"  ✨ El castillo de {jugador.nombre} se cura {curado} ({jugador.castillo}).")

    def robar(self, jugador: Jugador, cantidad: int = 1) -> None:
        robadas = jugador.robar(cantidad)
        if robadas:
            self.log(f"  🃏 {jugador.nombre} roba {len(robadas)} carta(s).")
        if jugador.sin_cartas:
            self.log(f"  ☠️ ¡{jugador.nombre} no tiene cartas para robar!")

    def descartar_al_azar(self, jugador: Jugador, cantidad: int = 1) -> None:
        for _ in range(cantidad):
            if not jugador.mano:
                return
            carta = random.choice(jugador.mano)
            jugador.mano.remove(carta)
            jugador.cementerio.append(carta)
            self.log(f"  🗑️ {jugador.nombre} descarta {carta.nombre}.")

    def destruir_aliado(self, dueno: Jugador, aliado: Aliado) -> None:
        if aliado not in dueno.aliados:
            return
        dueno.aliados.remove(aliado)
        dueno.cementerio.append(aliado)
        self.log(f"  ⚰️ {aliado.nombre} de {dueno.nombre} es destruido.")
        self.disparar(AL_MORIR, dueno, aliado)

    def verificar_muertes(self) -> None:
        for jugador in self.jugadores:
            for aliado in list(jugador.aliados):
                if self.fuerza_efectiva(jugador, aliado) <= 0:
                    self.destruir_aliado(jugador, aliado)

    # --- Habilidades ------------------------------------------------------------

    def disparar(self, disparador: str, jugador: Jugador, fuente: Carta) -> None:
        for habilidad in fuente.habilidades:
            if habilidad.disparador != disparador:
                continue
            objetivo = self._elegir_objetivo(habilidad, jugador, fuente)
            if habilidad.objetivo is not None and objetivo is None:
                continue  # sin objetivos válidos: el efecto se pierde
            self.log(f"  ⚡ {fuente.nombre} activa '{habilidad.nombre}'.")
            habilidad.efecto(self, jugador, fuente, objetivo)

    def _elegir_objetivo(self, habilidad, jugador: Jugador, fuente: Carta):
        if habilidad.objetivo is None:
            return None
        if habilidad.objetivo == OBJ_ALIADO_PROPIO:
            candidatos = [a for a in jugador.aliados if a is not fuente]
            if not candidatos:
                candidatos = list(jugador.aliados)
        elif habilidad.objetivo == OBJ_ALIADO_RIVAL:
            candidatos = list(self.rival(jugador).aliados)
        else:
            candidatos = []
        if not candidatos:
            return None
        return jugador.controlador.elegir_aliado(self, jugador, candidatos, habilidad)

    # --- Jugar cartas -------------------------------------------------------------

    def puede_pagar(self, jugador: Jugador, carta: Carta) -> bool:
        return jugador.oro_disponible >= jugador.coste_de(carta)

    def jugar_carta(self, jugador: Jugador, carta: Carta) -> bool:
        if carta not in jugador.mano or carta.tipo == TIPO_ORO:
            return False
        if not self.puede_pagar(jugador, carta):
            return False
        jugador.oro_disponible -= jugador.coste_de(carta)
        jugador.mano.remove(carta)
        self.log(f"  ▶️ {jugador.nombre} juega {carta}.")

        if carta.tipo == TIPO_ALIADO:
            carta.mareo = True
            carta.agotado = False
            jugador.aliados.append(carta)
            self.disparar(AL_ENTRAR, jugador, carta)
        elif carta.tipo in (TIPO_TALISMAN, TIPO_ARMA):
            self.disparar(AL_JUGAR, jugador, carta)
            jugador.cementerio.append(carta)
        self.verificar_muertes()
        return True

    # --- Fases del turno --------------------------------------------------------

    def fase_agrupacion(self, jugador: Jugador) -> None:
        for aliado in jugador.aliados:
            aliado.agotado = False
            aliado.mareo = False

    def fase_vigilia(self, jugador: Jugador) -> None:
        self.robar(jugador, 1)

    def fase_oro(self, jugador: Jugador) -> None:
        oros = [c for c in jugador.mano if c.tipo == TIPO_ORO]
        if not oros:
            return
        oro = jugador.controlador.elegir_oro(self, jugador, oros)
        if oro is not None:
            jugador.mano.remove(oro)
            jugador.oros_en_juego += 1
            self.log(f"  🪙 {jugador.nombre} baja un oro ({jugador.oros_en_juego} en juego).")

    def fase_principal(self, jugador: Jugador) -> None:
        jugador.oro_disponible = jugador.oros_en_juego
        jugador.controlador.fase_principal(self, jugador)

    def fase_ataque(self, jugador: Jugador) -> None:
        rival = self.rival(jugador)
        disponibles = [a for a in jugador.aliados if not a.agotado and not a.mareo]
        if not disponibles or not rival.esta_vivo():
            return
        atacantes = jugador.controlador.elegir_atacantes(self, jugador, disponibles)
        if not atacantes:
            return
        nombres = ", ".join(a.nombre for a in atacantes)
        self.log(f"  ⚔️ {jugador.nombre} ataca con: {nombres}.")

        for atacante in atacantes:
            atacante.agotado = True
            self.disparar(AL_ATACAR, jugador, atacante)
        self.verificar_muertes()
        atacantes = [a for a in atacantes if a in jugador.aliados]

        bloqueos: dict = {}
        if self.sin_bloqueos_de is not rival:
            bloqueables = [a for a in atacantes if not a.imbloqueable]
            libres = [a for a in rival.aliados if not a.agotado]
            if bloqueables and libres:
                bloqueos = rival.controlador.elegir_bloqueos(self, rival, bloqueables, libres)

        for atacante in atacantes:
            if atacante not in jugador.aliados:
                continue  # murió durante el combate
            bloqueador = bloqueos.get(id(atacante))
            if bloqueador is not None and bloqueador in rival.aliados:
                self._combate(jugador, atacante, rival, bloqueador)
            else:
                self.dana_castillo(rival, self.fuerza_efectiva(jugador, atacante))
            if not rival.esta_vivo():
                return

    def _combate(self, atacante_dueno: Jugador, atacante: Aliado, defensor_dueno: Jugador, bloqueador: Aliado) -> None:
        fuerza_atacante = self.fuerza_efectiva(atacante_dueno, atacante)
        fuerza_bloqueador = self.fuerza_efectiva(defensor_dueno, bloqueador)
        self.log(f"  🛡️ {bloqueador.nombre} (F{fuerza_bloqueador}) bloquea a {atacante.nombre} (F{fuerza_atacante}).")
        if fuerza_atacante >= fuerza_bloqueador:
            self.destruir_aliado(defensor_dueno, bloqueador)
        if fuerza_bloqueador >= fuerza_atacante:
            self.destruir_aliado(atacante_dueno, atacante)

    def fase_final(self, jugador: Jugador) -> None:
        curacion = jugador.bonos.get("curacion_final_turno", 0)
        if curacion:
            self.cura_castillo(jugador, curacion)
        self.sin_bloqueos_de = None

    # --- Bucle de la partida --------------------------------------------------------

    def turno(self, jugador: Jugador) -> None:
        self.turno_numero += 1
        self.log(f"\n===== Turno {self.turno_numero}: {jugador.nombre} "
                 f"(castillo {jugador.castillo} | rival {self.rival(jugador).castillo}) =====")
        fases = (self.fase_agrupacion, self.fase_vigilia, self.fase_oro,
                 self.fase_principal, self.fase_ataque, self.fase_final)
        for fase in fases:
            fase(jugador)
            if self._revisar_fin():
                return

    def _revisar_fin(self) -> bool:
        for jugador in self.jugadores:
            if not jugador.esta_vivo():
                self.ganador = self.rival(jugador)
                return True
        return False

    def jugar_partida(self) -> Jugador | None:
        for jugador in self.jugadores:
            jugador.preparar()
        activo = 0
        while self.ganador is None and self.turno_numero < LIMITE_TURNOS:
            self.turno(self.jugadores[activo])
            activo = 1 - activo
        if self.ganador:
            self.log(f"\n🏆 ¡{self.ganador.nombre} gana la partida!")
        return self.ganador
