"""Motor de la partida según las reglas oficiales.

Estructura del turno (formato Crónicas):
  1. Agrupación:  (A) los Oros pagados vuelven a la Reserva y los Aliados de la
                  Línea de Ataque vuelven a la Línea de Defensa; (B) el jugador
                  activo roba 1 carta (salvo quien parte, en su turno inicial).
  2. Vigilia:     (A) puede ponerse UN Oro de la mano en la Reserva — debe ser
                  la primera carta de la fase; (B) se juegan cartas pagando
                  con los Oros de la Reserva (Reserva → Oro Pagado).
  3. Batalla Mitológica: se declaran atacantes (pasan a la Línea de Ataque),
                  el defensor bloquea desde su Línea de Defensa y el daño se
                  asigna comparando fuerzas: la diferencia (o toda la fuerza
                  si no hay bloqueo) bota cartas del Castillo defensor. Quien
                  parte no puede declarar Batalla en su turno inicial.
  4. Fase Final:  efectos de fin de turno y descarte hasta el límite de mano (8).

El Castillo ES el mazo: cada punto de daño bota su primera carta al
Cementerio. Un jugador pierde cuando su Castillo se queda sin cartas.
"""

from __future__ import annotations

import random

from .cartas import (Aliado, Carta, TIPO_ALIADO, TIPO_ARMA, TIPO_ORO,
                     TIPO_TALISMAN, TIPO_TOTEM, Totem)
from .habilidades import (ACTIVADA, AL_ATACAR, AL_ENTRAR, AL_JUGAR, AL_MORIR,
                          OBJ_ALIADO_PROPIO, OBJ_ALIADO_RIVAL,
                          OBJ_PERMANENTE_RIVAL, coste_activada, es_anulacion,
                          es_cancelacion)
from .definicion_juego import MITOS_DEL_SUR
from .jugador import Jugador

# Valores por defecto (compatibilidad). El juego real los toma de la
# definición de la partida (`self.definicion`), no de estas constantes.
LIMITE_TURNOS = MITOS_DEL_SUR.limite_turnos  # tope de seguridad anti-partidas infinitas
MULLIGANS_MAXIMOS = MITOS_DEL_SUR.mulligans_maximos


class Motor:
    def __init__(self, jugador1: Jugador, jugador2: Jugador, silencioso: bool = False,
                 al_registrar=None, definicion=None):
        self.jugadores = [jugador1, jugador2]
        self.silencioso = silencioso
        self.al_registrar = al_registrar  # callback opcional para interfaces gráficas
        # La definición de la partida gobierna límites y reglas. Si no se
        # inyecta, se toma la del primer jugador (que por defecto es Mitos del Sur).
        self.definicion = definicion or getattr(jugador1, "definicion", MITOS_DEL_SUR)
        self.turno_numero = 0
        self.sin_bloqueos_de: Jugador | None = None
        self.ganador: Jugador | None = None
        # Razas de Aliado que entraron en juego en el turno en curso (para las
        # reducciones de coste "si jugaste <raza> este turno"). Ver `turno`.
        self.razas_jugadas_turno: set = set()
        # Cada jugador conoce su partida, para calcular costes que dependen del
        # rival o del historial del turno (spec 008).
        for jugador in self.jugadores:
            jugador._motor = self
        # Fase y jugador activos del turno en curso (para que la interfaz muestre
        # en qué punto del turno estamos). Ver `turno`.
        self.fase_actual: str | None = None
        self.jugador_activo: Jugador | None = None

    # --- Utilidades -----------------------------------------------------------

    def log(self, mensaje: str) -> None:
        if self.al_registrar is not None:
            self.al_registrar(mensaje)
        elif not self.silencioso:
            print(mensaje)

    def rival(self, jugador: Jugador) -> Jugador:
        return self.jugadores[1] if jugador is self.jugadores[0] else self.jugadores[0]

    def fuerza_efectiva(self, dueno: Jugador, aliado: Aliado) -> int:
        """Fuerza base + armas anexadas + tótems propios (por raza)."""
        fuerza = aliado.fuerza_base_total
        for totem in dueno.linea_apoyo:
            if totem.cancelada:
                continue  # un Tótem Cancelado deja de dar sus bonos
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
        estaba_cancelado = aliado.cancelada
        aliado.cancelada = False  # la Cancelación solo dura mientras está en juego
        if not estaba_cancelado:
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
        aliado.cancelada = False  # la Cancelación solo dura mientras está en juego
        zona.append(aliado)
        self.log(f"  {aliado.nombre} de {dueno.nombre} es enviado a la {nombre_zona}.")

    def remover_aliado(self, dueno: Jugador, aliado: Aliado) -> None:
        self._retirar_de_juego(dueno, aliado, dueno.remocion, "Remoción")

    def desterrar_aliado(self, dueno: Jugador, aliado: Aliado) -> None:
        self._retirar_de_juego(dueno, aliado, dueno.destierro, "zona de Destierro")

    def rebotar_aliado(self, dueno: Jugador, aliado: Aliado) -> None:
        """Devuelve un aliado a la mano de su dueño (sale de juego sin morir).

        Sus armas van al Cementerio, como en cualquier salida de juego.
        """
        self._retirar_de_juego(dueno, aliado, dueno.mano, "mano de su dueño")
        aliado.mareo = True  # al re-entrar tendrá mareo de nuevo

    def robar_control(self, nuevo_dueno: Jugador, aliado: Aliado) -> None:
        """Mueve un aliado al control de `nuevo_dueno` (a su Línea de Defensa).

        Sus armas anexadas viajan con él (el portador no sale del juego)."""
        viejo_dueno = self.rival(nuevo_dueno)
        if aliado not in viejo_dueno.aliados:
            return
        viejo_dueno.quitar_de_juego(aliado)
        aliado.mareo = True
        nuevo_dueno.linea_defensa.append(aliado)
        self.log(f"  {nuevo_dueno.nombre} toma el control de {aliado.nombre}.")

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

    @staticmethod
    def _con_efectos(carta: Carta) -> bool:
        """¿La carta tiene efectos que una Cancelación pueda apagar?"""
        return bool(carta.habilidades or carta.palabras_clave
                    or getattr(carta, "bono_continuo", None)
                    or getattr(carta, "imbloqueable", False))

    def cancelar_efectos(self, carta: Carta) -> None:
        """Cancela los efectos de una carta en juego: habilidades, palabras
        clave y bonos continuos se apagan mientras siga en juego. La carta
        permanece en su línea con su fuerza y armas intactas."""
        carta.cancelada = True
        if isinstance(carta, Aliado):
            carta.imbloqueable = False
        self.log(f"  Los efectos de {carta.nombre} quedan Cancelados.")

    def disparar(self, disparador: str, jugador: Jugador, fuente: Carta) -> None:
        if fuente.cancelada:
            return  # una carta Cancelada no dispara sus habilidades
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
        elif habilidad.objetivo == OBJ_PERMANENTE_RIVAL:
            # Aliados y Tótems rivales en juego que tengan efectos que
            # Cancelar (apuntar a lo vanila o ya Cancelado no logra nada).
            rival = self.rival(jugador)
            candidatos = [c for c in rival.aliados + rival.linea_apoyo
                          if not c.tiene("inmunidad") and not c.cancelada
                          and self._con_efectos(c)]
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
            if carta.raza:
                self.razas_jugadas_turno.add(carta.raza)
            jugador.linea_defensa.append(carta)
            # Ventana de respuesta: el rival puede Cancelar los efectos del
            # permanente que entra (la carta entra igual, pero apagada).
            self._intentar_cancelacion(jugador, carta)
            carta.mareo = not carta.tiene("furia")  # 'furia': ataca al entrar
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
            self._intentar_cancelacion(jugador, carta)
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

    def _intentar_cancelacion(self, jugador: Jugador, carta: Carta) -> bool:
        """Ofrece al rival Cancelar los efectos del permanente que entra.

        A diferencia de la Anulación, la carta entra igual al juego: solo sus
        efectos quedan apagados. True si fue Cancelada.
        """
        rival = self.rival(jugador)
        if not rival.esta_vivo():
            return False
        if not self._con_efectos(carta):
            return False  # nada que Cancelar
        cancelaciones = [c for c in rival.mano
                         if es_cancelacion(c) and self.puede_pagar(rival, c)]
        if not cancelaciones:
            return False
        decidir = getattr(rival.controlador, "decidir_cancelacion", None)
        if decidir is None:
            return False
        eleccion = decidir(self, rival, carta, cancelaciones)
        if eleccion is None or eleccion not in cancelaciones:
            return False
        rival.pagar(rival.coste_de(eleccion))
        rival.mano.remove(eleccion)
        rival.cementerio.append(eleccion)
        self.log(f"  {rival.nombre} responde con {eleccion.nombre}:")
        self.cancelar_efectos(carta)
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

    # --- Habilidades activadas --------------------------------------------------

    def _activadas_jugables(self, jugador: Jugador) -> list[tuple[Carta, "object"]]:
        """(fuente, habilidad) con habilidad ACTIVADA pagable, como en una
        partida real de MyL: cartas en juego (Aliados de Defensa + Ataque y
        Tótems de la Línea de Apoyo) y también la mano, el Cementerio y el
        Destierro. Solo incluye las que el jugador puede pagar con sus Oros
        de la Reserva; las cartas Canceladas no ofrecen sus habilidades.
        """
        resultado: list[tuple[Carta, object]] = []
        fuentes = (jugador.aliados + jugador.linea_apoyo + jugador.mano
                   + jugador.cementerio + jugador.destierro)
        for fuente in fuentes:
            if fuente.cancelada:
                continue
            for habilidad in fuente.habilidades:
                if (habilidad.disparador == ACTIVADA
                        and len(jugador.reserva_oro) >= coste_activada(habilidad)):
                    resultado.append((fuente, habilidad))
        return resultado

    def activar_habilidad(self, jugador: Jugador, fuente: Carta, habilidad) -> bool:
        """Dispara una habilidad ACTIVADA pagando su coste en Oros. True si se activó."""
        if habilidad.disparador != ACTIVADA or fuente.cancelada:
            return False
        coste = coste_activada(habilidad)
        if len(jugador.reserva_oro) < coste:
            return False
        # Se valida el objetivo ANTES de cobrar: si el efecto exige objetivo y no
        # hay candidatos, no se activa ni se paga.
        objetivo = self._elegir_objetivo(habilidad, jugador, fuente)
        if habilidad.objetivo is not None and objetivo is None:
            return False
        jugador.pagar(coste)
        self.log(f"  {jugador.nombre} activa '{habilidad.nombre}' de {fuente.nombre} "
                 f"(paga {coste} Oro).")
        habilidad.efecto(self, jugador, fuente, objetivo)
        self.verificar_muertes()
        return True

    def _ventana_activadas(self, activo: Jugador) -> None:
        """Ventana de prioridad para habilidades ACTIVADA (interrupción total).

        Espejo de `_ventana_relampago`: ambos jugadores pueden disparar
        habilidades de cartas en juego; empieza el rival (reactivo) y termina
        tras doble pase. No prompta a quien no tenga habilidades activables.
        """
        orden = (self.rival(activo), activo)
        pases, indice, rondas = 0, 0, 0
        while pases < 2 and rondas < 30:
            if not all(j.esta_vivo() for j in self.jugadores):
                return
            jugador = orden[indice]
            activadas = self._activadas_jugables(jugador)
            eleccion = None
            if activadas:
                elegir = getattr(jugador.controlador, "elegir_activada", None)
                if elegir is not None:
                    eleccion = elegir(self, jugador, activadas)
            if eleccion is not None and eleccion in activadas:
                fuente, habilidad = eleccion
                if self.activar_habilidad(jugador, fuente, habilidad):
                    pases = 0
                else:
                    pases += 1
            else:
                pases += 1
            indice = 1 - indice
            rondas += 1

    def _confirmar_inicio_fase(self, jugador: Jugador, nombre: str) -> None:
        """Deja que el jugador activo confirme el inicio de la fase.

        Solo bloquea si su controlador implementa `confirmar_fase` (interfaces
        humanas). La IA y la consola por defecto continúan sin pausar.
        """
        confirmar = getattr(jugador.controlador, "confirmar_fase", None)
        if confirmar is not None:
            confirmar(self, jugador, nombre)

    # --- Fases del turno --------------------------------------------------------

    def fase_agrupacion(self, jugador: Jugador) -> None:
        # Paso A (Reagrupar): los Oros pagados se enderezan (vuelven a la
        # Reserva) y los Aliados regresan de la Línea de Ataque a la de Defensa.
        jugador.reserva_oro.extend(jugador.oro_pagado)
        jugador.oro_pagado.clear()
        jugador.linea_defensa.extend(jugador.linea_ataque)
        jugador.linea_ataque.clear()
        for aliado in jugador.linea_defensa:
            aliado.mareo = False
        jugador.proteccion_restante = 0
        # Paso B (Robo del turno): el jugador que parte NO roba en su turno
        # inicial (el primer turno de la partida), para compensar la iniciativa.
        if self.turno_numero == 1:
            self.log(f"  {jugador.nombre} no roba en su turno inicial (parte la partida).")
        else:
            self.robar(jugador, 1)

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
        # Regla de Crónicas: quien parte no puede declarar Batalla en su turno
        # inicial (el primer turno de la partida).
        if self.turno_numero == 1:
            return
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
        # Paso C (Comprobación de mano): descarta hasta el límite de mano del
        # juego. El robo del turno ocurre en la Fase de Agrupación, no aquí.
        while len(jugador.mano) > self.definicion.limite_mano:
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
        self.razas_jugadas_turno = set()  # historial de razas del turno nuevo
        rival = self.rival(jugador)
        self.log(f"\n===== Turno {self.turno_numero}: {jugador.nombre} "
                 f"(castillo {len(jugador.castillo)} | rival {len(rival.castillo)}) =====")
        self.jugador_activo = jugador
        fases = (("Agrupación", self.fase_agrupacion),
                 ("Vigilia", self.fase_vigilia),
                 ("Batalla Mitológica", self.fase_batalla),
                 ("Fase Final", self.fase_final))
        for nombre, fase in fases:
            self.fase_actual = nombre
            self.log(f"-- Fase de {nombre} · {jugador.nombre} --")
            # El jugador activo decide iniciar la fase (interfaces humanas lo
            # confirman; la IA continúa sin pausar).
            self._confirmar_inicio_fase(jugador, nombre)
            # Puntos de prioridad: cualquiera puede jugar cartas 'relámpago' o
            # activar habilidades de sus cartas en juego. Aquí el oponente puede
            # responder con Relámpago antes de que la fase se resuelva.
            self._ventana_relampago(jugador)
            self._ventana_activadas(jugador)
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
        # Primero AMBOS jugadores roban su mano inicial de 8 (da igual quién
        # parta): así ninguno decide su mulligan mientras el otro no ha robado.
        for jugador in self.jugadores:
            jugador.preparar()
            self.log(f"{jugador.nombre} roba su mano inicial de {len(jugador.mano)} cartas.")
        # Luego, con ambas manos ya servidas, cada uno decide su mulligan.
        for jugador in self.jugadores:
            repeticion = 0
            while (repeticion < self.definicion.mulligans_maximos
                   and jugador.mano
                   and jugador.controlador.decidir_mulligan(self, jugador)):
                repeticion += 1
                jugador.mulligan(repeticion)
                self.log(f"  {jugador.nombre} hace mulligan y roba {len(jugador.mano)} cartas.")

    def jugar_partida(self, activo: int = 0) -> Jugador | None:
        self.preparar_jugadores()
        while self.ganador is None and self.turno_numero < self.definicion.limite_turnos:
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
