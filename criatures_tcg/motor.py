"""Motor de la partida según las reglas oficiales.

Estructura del turno:
  1. Agrupación:  los Oros pagados vuelven a la Reserva y los Aliados de la
                  Línea de Ataque vuelven a la Línea de Defensa.
  2. Vigilia:     (A) puede ponerse UN Oro de la mano en la Reserva — debe ser
                  la primera carta de la fase; (B) se juegan cartas pagando
                  con los Oros de la Reserva (Reserva → Oro Pagado).
  3. Batalla Mitológica: se declaran atacantes (pasan a la Línea de Ataque),
                  el defensor bloquea desde su Línea de Defensa y el daño se
                  asigna comparando fuerzas: la diferencia (o toda la fuerza
                  si no hay bloqueo) bota cartas del Castillo defensor.
  4. Fase Final:  efectos de fin de turno, el jugador activo roba 1 carta y
                  descarta hasta el límite de mano (8).

El Castillo ES el mazo: cada punto de daño bota su primera carta al
Cementerio. Un jugador pierde cuando su Castillo se queda sin cartas.
"""

from __future__ import annotations

import random

from .cartas import (Aliado, Carta, TIPO_ALIADO, TIPO_ARMA, TIPO_ORO,
                     TIPO_TALISMAN, TIPO_TOTEM, Totem)
from .habilidades import (AL_ATACAR, AL_ENTRAR, AL_JUGAR, AL_MORIR,
                          OBJ_ALIADO_PROPIO, OBJ_ALIADO_RIVAL, es_anulacion)
from .jugador import Jugador, LIMITE_MANO

LIMITE_TURNOS = 200  # tope de seguridad para evitar partidas infinitas
MULLIGANS_MAXIMOS = 7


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
        """Fuerza base + armas anexadas + tótems propios (por raza) + árbol."""
        fuerza = aliado.fuerza_base_total + dueno.bonos.get("fuerza_aliados", 0)
        for totem in dueno.linea_apoyo:
            bono = getattr(totem, "bono_continuo", {})
            raza = bono.get("raza")
            if raza is None or raza == aliado.raza:
                fuerza += bono.get("fuerza_aliados", 0)
        return max(0, fuerza)

    # --- Acciones básicas -------------------------------------------------------

    def dana_castillo(self, jugador: Jugador, cantidad: int) -> None:
        if jugador.proteccion_restante > 0:
            absorbido = min(jugador.proteccion_restante, cantidad)
            jugador.proteccion_restante -= absorbido
            cantidad -= absorbido
            if absorbido:
                self.log(f"  El castillo de {jugador.nombre} resiste {absorbido} de daño.")
        if cantidad <= 0:
            return
        # Se bota de a una carta para respetar 'barrera': si una carta botada
        # tiene barrera, la secuencia de daño en curso se detiene.
        botadas: list[Carta] = []
        detenido = False
        for _ in range(cantidad):
            sacadas = jugador.botar(1)
            if not sacadas:
                break
            botadas.append(sacadas[0])
            if sacadas[0].tiene("barrera"):
                detenido = True
                break
        self.log(f"  El castillo de {jugador.nombre} bota {len(botadas)} carta(s) "
                 f"({len(jugador.castillo)} restantes).")
        if detenido:
            self.log(f"  ¡{botadas[-1].nombre} activa Barrera: el daño se detiene!")

    def robar(self, jugador: Jugador, cantidad: int = 1) -> None:
        robadas = jugador.robar(cantidad)
        if robadas:
            self.log(f"  {jugador.nombre} roba {len(robadas)} carta(s).")
        if not jugador.castillo:
            self.log(f"  ¡El castillo de {jugador.nombre} se quedó sin cartas!")

    def descartar_al_azar(self, jugador: Jugador, cantidad: int = 1) -> None:
        for _ in range(cantidad):
            if not jugador.mano:
                return
            carta = random.choice(jugador.mano)
            jugador.mano.remove(carta)
            jugador.cementerio.append(carta)
            self.log(f"  {jugador.nombre} descarta {carta.nombre}.")

    def destruir_aliado(self, dueno: Jugador, aliado: Aliado) -> None:
        if aliado not in dueno.aliados:
            return
        dueno.quitar_de_juego(aliado)
        # Las armas anexadas van al Cementerio junto con su portador.
        for arma in aliado.armas:
            dueno.cementerio.append(arma)
            self.log(f"  {arma.nombre} se destruye junto a su portador.")
        aliado.armas.clear()
        dueno.cementerio.append(aliado)
        self.log(f"  {aliado.nombre} de {dueno.nombre} es destruido.")
        self.disparar(AL_MORIR, dueno, aliado)

    def _retirar_de_juego(self, dueno: Jugador, aliado: Aliado, zona: list, nombre_zona: str) -> None:
        """Saca un aliado del juego SIN que muera (no dispara 'al morir').

        Sus armas anexadas sí van al Cementerio, como cuando el portador sale.
        """
        if aliado not in dueno.aliados:
            return
        dueno.quitar_de_juego(aliado)
        for arma in aliado.armas:
            dueno.cementerio.append(arma)
            self.log(f"  {arma.nombre} se destruye al perder a su portador.")
        aliado.armas.clear()
        zona.append(aliado)
        self.log(f"  {aliado.nombre} de {dueno.nombre} es enviado a la {nombre_zona}.")

    def remover_aliado(self, dueno: Jugador, aliado: Aliado) -> None:
        self._retirar_de_juego(dueno, aliado, dueno.remocion, "Remoción")

    def desterrar_aliado(self, dueno: Jugador, aliado: Aliado) -> None:
        self._retirar_de_juego(dueno, aliado, dueno.destierro, "zona de Destierro")

    def verificar_muertes(self) -> None:
        for jugador in self.jugadores:
            for aliado in list(jugador.aliados):
                if self.fuerza_efectiva(jugador, aliado) <= 0:
                    self.destruir_aliado(jugador, aliado)

    def _zonas_de(self, jugador: Jugador) -> dict:
        """Mapa nombre → lista de zona, para mover cartas de forma genérica."""
        return {
            "mano": jugador.mano,
            "castillo": jugador.castillo,
            "cementerio": jugador.cementerio,
            "destierro": jugador.destierro,
            "remocion": jugador.remocion,
            "linea_defensa": jugador.linea_defensa,
            "linea_ataque": jugador.linea_ataque,
            "linea_apoyo": jugador.linea_apoyo,
            "reserva_oro": jugador.reserva_oro,
            "oro_pagado": jugador.oro_pagado,
        }

    def mover_a_zona(self, dueno: Jugador, carta: Carta, destino: str) -> bool:
        """Mueve una carta a otra zona del mismo jugador. Base para los efectos
        de habilidad que reubican cartas (buscar, barajar, agrupar, etc.).

        No dispara 'al morir': para destrucción usar `destruir_aliado`. Devuelve
        False si el destino no existe o la carta no está en ninguna zona.
        """
        zonas = self._zonas_de(dueno)
        if destino not in zonas:
            return False
        for zona in zonas.values():
            if carta in zona:
                zona.remove(carta)
                zonas[destino].append(carta)
                return True
        return False

    # --- Habilidades ------------------------------------------------------------

    def disparar(self, disparador: str, jugador: Jugador, fuente: Carta) -> None:
        for habilidad in fuente.habilidades:
            if habilidad.disparador != disparador:
                continue
            objetivo = self._elegir_objetivo(habilidad, jugador, fuente)
            if habilidad.objetivo is not None and objetivo is None:
                continue  # sin objetivos válidos: el efecto se pierde
            self.log(f"  {fuente.nombre} activa '{habilidad.nombre}'.")
            habilidad.efecto(self, jugador, fuente, objetivo)

    def _elegir_objetivo(self, habilidad, jugador: Jugador, fuente: Carta):
        if habilidad.objetivo is None:
            return None
        if habilidad.objetivo == OBJ_ALIADO_PROPIO:
            candidatos = [a for a in jugador.aliados if a is not fuente]
            if not candidatos:
                candidatos = list(jugador.aliados)
        elif habilidad.objetivo == OBJ_ALIADO_RIVAL:
            # 'inmunidad': el aliado no puede ser elegido por efectos del rival.
            candidatos = [a for a in self.rival(jugador).aliados
                          if not a.tiene("inmunidad")]
        else:
            candidatos = []
        if not candidatos:
            return None
        return jugador.controlador.elegir_aliado(self, jugador, candidatos, habilidad)

    # --- Jugar cartas -------------------------------------------------------------

    def puede_pagar(self, jugador: Jugador, carta: Carta) -> bool:
        return len(jugador.reserva_oro) >= jugador.coste_de(carta)

    def _zona_lista(self, jugador: Jugador, zona_origen: str) -> list | None:
        return {"mano": jugador.mano, "cementerio": jugador.cementerio,
                "destierro": jugador.destierro}.get(zona_origen)

    def zonas_jugables(self, jugador: Jugador) -> list[tuple[Carta, str]]:
        """Cartas jugables ahora FUERA de la mano: (carta, zona).

        'exhumar' habilita jugar desde el Cementerio; 'retorno' desde el
        Destierro. Se filtran por coste pagable.
        """
        extra: list[tuple[Carta, str]] = []
        for carta in jugador.cementerio:
            if (carta.tiene("exhumar") and carta.tipo != TIPO_ORO
                    and self.puede_pagar(jugador, carta)):
                extra.append((carta, "cementerio"))
        for carta in jugador.destierro:
            if (carta.tiene("retorno") and carta.tipo != TIPO_ORO
                    and self.puede_pagar(jugador, carta)):
                extra.append((carta, "destierro"))
        return extra

    def jugar_carta(self, jugador: Jugador, carta: Carta, zona_origen: str = "mano") -> bool:
        origen = self._zona_lista(jugador, zona_origen)
        if origen is None or carta not in origen or carta.tipo == TIPO_ORO:
            return False
        # Jugar desde otra zona exige la palabra clave correspondiente.
        if zona_origen == "cementerio" and not carta.tiene("exhumar"):
            return False
        if zona_origen == "destierro" and not carta.tiene("retorno"):
            return False
        if es_anulacion(carta):
            return False  # las Anulaciones solo se juegan como respuesta
        if carta.tipo == TIPO_ARMA and not jugador.aliados:
            return False  # un Arma necesita un portador
        if not self.puede_pagar(jugador, carta):
            return False
        jugador.pagar(jugador.coste_de(carta))
        origen.remove(carta)
        self.log(f"  {jugador.nombre} juega {carta}.")

        # Ventana de respuesta: el rival puede Anular la carta jugada.
        if self._intentar_anulacion(jugador, carta):
            jugador.cementerio.append(carta)
            self.verificar_muertes()
            return True

        desde_otra_zona = zona_origen != "mano"
        if carta.tipo == TIPO_ALIADO:
            carta.mareo = not carta.tiene("furia")  # 'furia': ataca al entrar
            jugador.linea_defensa.append(carta)
            self.disparar(AL_ENTRAR, jugador, carta)
        elif carta.tipo == TIPO_ARMA:
            portador = jugador.controlador.elegir_aliado(
                self, jugador, list(jugador.aliados), _HABILIDAD_EQUIPAR)
            if portador is not None:
                portador.armas.append(carta)
                self.log(f"  {carta.nombre} se anexa a {portador.nombre}.")
            else:
                jugador.cementerio.append(carta)
        elif carta.tipo == TIPO_TOTEM:
            jugador.linea_apoyo.append(carta)
            self.disparar(AL_ENTRAR, jugador, carta)
        elif carta.tipo == TIPO_TALISMAN:
            self.disparar(AL_JUGAR, jugador, carta)
            if desde_otra_zona:
                # 'exhumar'/'retorno': si es Talismán, se remueve tras jugarse.
                jugador.remocion.append(carta)
                self.log(f"  {carta.nombre} se remueve tras jugarse desde {zona_origen}.")
            else:
                jugador.cementerio.append(carta)
        self.verificar_muertes()
        return True

    def _intentar_anulacion(self, jugador: Jugador, carta: Carta) -> bool:
        """Ofrece al rival anular la carta recién jugada. True si fue anulada."""
        rival = self.rival(jugador)
        if not rival.esta_vivo():
            return False
        anulaciones = [c for c in rival.mano
                       if es_anulacion(c) and self.puede_pagar(rival, c)]
        if not anulaciones:
            return False
        eleccion = rival.controlador.decidir_anulacion(self, rival, carta, anulaciones)
        if eleccion is None or eleccion not in anulaciones:
            return False
        rival.pagar(rival.coste_de(eleccion))
        rival.mano.remove(eleccion)
        rival.cementerio.append(eleccion)
        self.log(f"  {rival.nombre} responde con {eleccion.nombre}: "
                 f"¡{carta.nombre} es Anulada y va al Cementerio sin efecto!")
        return True

    def _guerra_de_talismanes(self, defensor: Jugador, atacante: Jugador) -> None:
        """Ventana alternada de Talismanes; comienza el defensor."""
        orden = (defensor, atacante)
        pases, indice, rondas = 0, 0, 0
        anunciada = False
        while pases < 2 and rondas < 20:
            jugador = orden[indice]
            if not all(j.esta_vivo() for j in self.jugadores):
                return
            jugables = [c for c in jugador.mano
                        if c.tipo == TIPO_TALISMAN and not es_anulacion(c)
                        and self.puede_pagar(jugador, c)]
            eleccion = None
            if jugables:
                eleccion = jugador.controlador.elegir_talisman_guerra(self, jugador, jugables)
            if eleccion is not None and eleccion in jugables:
                if not anunciada:
                    self.log("  -- Guerra de Talismanes --")
                    anunciada = True
                if self.jugar_carta(jugador, eleccion):
                    pases = 0
                else:
                    pases += 1
            else:
                pases += 1
            indice = 1 - indice
            rondas += 1

    def _relampago_jugables(self, jugador: Jugador) -> list[tuple[Carta, str]]:
        """(carta, zona) con 'relámpago' que el jugador puede jugar ahora."""
        resultado: list[tuple[Carta, str]] = []
        for carta in jugador.mano:
            if (carta.tiene("relampago") and carta.tipo != TIPO_ORO
                    and not es_anulacion(carta) and self.puede_pagar(jugador, carta)):
                resultado.append((carta, "mano"))
        for carta, zona in self.zonas_jugables(jugador):
            if carta.tiene("relampago") and not es_anulacion(carta):
                resultado.append((carta, zona))
        return resultado

    def _ventana_relampago(self, activo: Jugador) -> None:
        """Ventana de prioridad para cartas 'relámpago' (interrupción total).

        Ambos jugadores pueden jugar cartas relámpago; empieza el rival
        (reactivo) y termina tras doble pase. No prompta a quien no tenga
        cartas relámpago jugables. Se abre en los puntos de prioridad del turno
        (inicio de fase y sub-pasos de combate), nunca dentro de `jugar_carta`,
        para no recurir.
        """
        orden = (self.rival(activo), activo)
        pases, indice, rondas = 0, 0, 0
        while pases < 2 and rondas < 30:
            if not all(j.esta_vivo() for j in self.jugadores):
                return
            jugador = orden[indice]
            jugables = self._relampago_jugables(jugador)
            eleccion = None
            if jugables:
                eleccion = jugador.controlador.elegir_relampago(self, jugador, jugables)
            if eleccion is not None and eleccion in jugables:
                carta, zona = eleccion
                if self.jugar_carta(jugador, carta, zona_origen=zona):
                    pases = 0
                else:
                    pases += 1
            else:
                pases += 1
            indice = 1 - indice
            rondas += 1

    # --- Fases del turno --------------------------------------------------------

    def fase_agrupacion(self, jugador: Jugador) -> None:
        jugador.reserva_oro.extend(jugador.oro_pagado)
        jugador.oro_pagado.clear()
        jugador.linea_defensa.extend(jugador.linea_ataque)
        jugador.linea_ataque.clear()
        for aliado in jugador.linea_defensa:
            aliado.mareo = False
        jugador.proteccion_restante = jugador.bonos.get("proteccion_por_turno", 0)

    def fase_vigilia(self, jugador: Jugador) -> None:
        # (A) Un Oro opcional: debe ser la primera carta jugada de la fase.
        oros = [c for c in jugador.mano if c.tipo == TIPO_ORO]
        if oros:
            oro = jugador.controlador.elegir_oro(self, jugador, oros)
            if oro is not None:
                jugador.mano.remove(oro)
                jugador.reserva_oro.append(oro)
                self.log(f"  {jugador.nombre} pone un Oro en su Reserva "
                         f"({len(jugador.reserva_oro)} disponibles).")
        # (B) Jugar cartas sin límite, pagando costes.
        jugador.controlador.fase_principal(self, jugador)

    def fase_batalla(self, jugador: Jugador) -> None:
        rival = self.rival(jugador)
        disponibles = [a for a in jugador.linea_defensa if not a.mareo]
        if not disponibles or not rival.esta_vivo():
            return
        atacantes = jugador.controlador.elegir_atacantes(self, jugador, disponibles)
        atacantes = [a for a in atacantes if a in disponibles]
        if not atacantes:
            return
        for atacante in atacantes:
            jugador.linea_defensa.remove(atacante)
            jugador.linea_ataque.append(atacante)
        nombres = ", ".join(a.nombre for a in atacantes)
        self.log(f"  {jugador.nombre} ataca con: {nombres}.")

        for atacante in atacantes:
            self.disparar(AL_ATACAR, jugador, atacante)
        self.verificar_muertes()
        atacantes = [a for a in atacantes if a in jugador.linea_ataque]

        # Punto de prioridad: responder a los atacantes con cartas 'relámpago'.
        self._ventana_relampago(jugador)
        if not all(j.esta_vivo() for j in self.jugadores):
            return
        atacantes = [a for a in atacantes if a in jugador.linea_ataque]

        bloqueos: dict = {}
        if self.sin_bloqueos_de is not rival:
            bloqueables = [a for a in atacantes if not a.imbloqueable]
            libres = list(rival.linea_defensa)  # solo bloquea la Línea de Defensa
            if bloqueables and libres:
                bloqueos = rival.controlador.elegir_bloqueos(self, rival, bloqueables, libres)

        # Guerra de Talismanes: empieza el defensor, se alterna hasta doble pase.
        self._guerra_de_talismanes(rival, jugador)
        if not all(j.esta_vivo() for j in self.jugadores):
            return
        atacantes = [a for a in atacantes if a in jugador.linea_ataque]

        for atacante in atacantes:
            if atacante not in jugador.linea_ataque:
                continue  # murió durante la batalla
            bloqueador = bloqueos.get(id(atacante))
            if bloqueador is not None and bloqueador in rival.linea_defensa:
                self._combate(jugador, atacante, rival, bloqueador)
            else:
                self.dana_castillo(rival, self.fuerza_efectiva(jugador, atacante))
            if not rival.esta_vivo():
                return

    def _combate(self, atacante_dueno: Jugador, atacante: Aliado,
                 defensor_dueno: Jugador, bloqueador: Aliado) -> None:
        """Tabla oficial: la diferencia de fuerzas daña el Castillo defensor."""
        fuerza_atacante = self.fuerza_efectiva(atacante_dueno, atacante)
        fuerza_bloqueador = self.fuerza_efectiva(defensor_dueno, bloqueador)
        self.log(f"  {bloqueador.nombre} (F{fuerza_bloqueador}) bloquea a "
                 f"{atacante.nombre} (F{fuerza_atacante}).")
        if fuerza_bloqueador > fuerza_atacante:
            self.destruir_aliado(atacante_dueno, atacante)
        elif fuerza_bloqueador == fuerza_atacante:
            self.destruir_aliado(atacante_dueno, atacante)
            self.destruir_aliado(defensor_dueno, bloqueador)
        else:
            self.destruir_aliado(defensor_dueno, bloqueador)
            # 'absorción': el bloqueador reduce a cero el daño que se filtra.
            if bloqueador.tiene("absorcion"):
                self.log(f"  {bloqueador.nombre} absorbe el daño: no se filtra al Castillo.")
            else:
                self.dana_castillo(defensor_dueno, fuerza_atacante - fuerza_bloqueador)

    def fase_final(self, jugador: Jugador) -> None:
        recuperacion = jugador.bonos.get("recuperacion_final_turno", 0)
        for _ in range(recuperacion):
            if not jugador.cementerio:
                break
            carta = jugador.cementerio.pop()
            jugador.castillo.insert(0, carta)  # al fondo del Castillo
            self.log(f"  {jugador.nombre} recupera {carta.nombre} a su Castillo.")
        self.robar(jugador, 1)
        while len(jugador.mano) > LIMITE_MANO:
            carta = jugador.controlador.elegir_descarte(self, jugador)
            if carta not in jugador.mano:
                carta = jugador.mano[0]
            jugador.mano.remove(carta)
            jugador.cementerio.append(carta)
            self.log(f"  {jugador.nombre} descarta {carta.nombre} (límite de mano).")
        self.sin_bloqueos_de = None

    # --- Bucle de la partida --------------------------------------------------------

    def turno(self, jugador: Jugador) -> None:
        self.turno_numero += 1
        rival = self.rival(jugador)
        self.log(f"\n===== Turno {self.turno_numero}: {jugador.nombre} "
                 f"(castillo {len(jugador.castillo)} | rival {len(rival.castillo)}) =====")
        fases = (self.fase_agrupacion, self.fase_vigilia, self.fase_batalla, self.fase_final)
        for fase in fases:
            # Punto de prioridad: cualquiera puede jugar cartas 'relámpago'.
            self._ventana_relampago(jugador)
            if self._revisar_fin():
                return
            fase(jugador)
            if self._revisar_fin():
                return

    def _revisar_fin(self) -> bool:
        for jugador in self.jugadores:
            if not jugador.esta_vivo():
                self.ganador = self.rival(jugador)
                return True
        return False

    def preparar_jugadores(self) -> None:
        for jugador in self.jugadores:
            jugador.preparar()
            repeticion = 0
            while (repeticion < MULLIGANS_MAXIMOS
                   and jugador.mano
                   and jugador.controlador.decidir_mulligan(self, jugador)):
                repeticion += 1
                jugador.mulligan(repeticion)
                self.log(f"  {jugador.nombre} hace mulligan y roba {len(jugador.mano)} cartas.")

    def jugar_partida(self) -> Jugador | None:
        self.preparar_jugadores()
        activo = 0
        while self.ganador is None and self.turno_numero < LIMITE_TURNOS:
            self.turno(self.jugadores[activo])
            activo = 1 - activo
        if self.ganador:
            self.log(f"\n¡{self.ganador.nombre} gana la partida!")
        return self.ganador


# Pseudo-habilidad usada solo para pedir el portador de un Arma al controlador.
from .habilidades import Habilidad as _Habilidad  # noqa: E402


def _sin_efecto(motor, jugador, fuente, objetivo=None):
    pass


_HABILIDAD_EQUIPAR = _Habilidad(
    "Equipar", "Elige el Aliado que portará esta Arma.",
    AL_JUGAR, _sin_efecto, objetivo=OBJ_ALIADO_PROPIO)
