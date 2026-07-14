# Resumen técnico del manual oficial de Mitos y Leyendas

Síntesis de las **mecánicas** del manual oficial de reglas de Mitos y Leyendas
(Fenix Entertainment), parafraseada como referencia de diseño para adaptar el
motor de Criatures TCG. El PDF original no se incluye en el repositorio por
derechos de autor; este documento solo recoge hechos de las reglas.

## Conceptos núcleo

- **El Castillo ES el mazo**: una baraja de 50 cartas. No hay puntos de vida:
  cada punto de daño "bota" (envía) la primera carta del Castillo al
  Cementerio. Un jugador pierde cuando su Castillo se queda sin cartas.
- **Anatomía de una carta**: Coste (oros para jugarla), Fuerza (daño que
  inflige, solo Aliados), Raza (solo Aliados; algunas habilidades interactúan
  con ella) y Habilidad (texto de efecto).

## Tipos de carta

| Tipo | Comportamiento |
|---|---|
| **Aliado** | Ataca el Castillo rival y defiende el propio. Permanece en juego hasta ser destruido o retirado por un efecto. |
| **Talismán** | Hechizo o evento; aplica su efecto y va al Cementerio. |
| **Arma** | Se **anexa** a un Aliado portador; le da bonos de fuerza o habilidades nuevas. Si el portador sale del juego, todas sus armas anexadas se destruyen. |
| **Tótem** | Altar/locación; entra en la Línea de Apoyo y modifica el juego de forma continua mientras permanezca. |
| **Oro** | Recurso para pagar costes. Algunos Oros tienen habilidades ("Oro sin habilidad" es el básico). |

## Zonas del juego

Fuera del juego: **Castillo** (mazo), **Mano**, **Cementerio**, **Remoción**
(cartas retiradas del juego por efectos, ubicada al lado izquierdo del Oro
Pagado y sobre el Cementerio) y **Destierro** (exilio prácticamente
irrecuperable, ubicado debajo del Cementerio).

**El Castillo está boca abajo**: sus cartas son información oculta y solo se
revelan cuando salen de él — botadas al Cementerio por daño, enviadas a la
Remoción o al Destierro, robadas a la mano, o movidas por el efecto de una
habilidad. Retirar una carta a la Remoción o al Destierro no la "mata": no
dispara las habilidades de "al morir".

Campo de batalla: **Línea de Defensa** (los Aliados entran aquí y solo aquí
pueden bloquear), **Línea de Ataque** (los atacantes se mueven aquí; mientras
estén aquí no pueden bloquear), **Línea de Apoyo** (Tótems), **Reserva de
Oro** (oros disponibles) y **Oro Pagado** (oros ya usados este turno, no
disponibles).

## Preparativos de la partida

1. Se decide al azar quién comienza.
2. Cada jugador pone un Oro sin habilidad de su Castillo en su Reserva de Oro.
3. Cada jugador baraja su Castillo y roba 8 cartas.
4. **Mulligan**: un jugador puede devolver su mano, barajar y robar una mano
   nueva, con una carta menos por cada repetición.

## Estructura del turno

1. **Fase de Agrupación**: los Oros de Oro Pagado vuelven a la Reserva; los
   Aliados de la Línea de Ataque vuelven a la Línea de Defensa.
2. **Fase de Vigilia**:
   - (A) Puede ponerse **un** Oro de la mano en la Reserva; debe ser la
     primera carta jugada de la fase o se pierde la opción.
   - (B) Se juegan cartas sin límite de cantidad, pagando costes con los Oros
     de la Reserva (cada pago mueve Oros de Reserva → Oro Pagado).
3. **Batalla Mitológica**:
   - (A) **Declarar atacantes**: se mueven de Defensa a Ataque. Los Aliados
     que entraron en juego este turno no pueden atacar.
   - (B) **Declarar bloqueadores**: el defensor asigna Aliados de su Línea de
     Defensa, cada bloqueador a un atacante distinto no bloqueado ya.
   - (C) **Guerra de Talismanes**: empezando por el defensor y alternando,
     ambos pueden jugar Talismanes o usar habilidades.
   - (D) **Asignación de daño**, comparando fuerzas por pareja:
     - bloqueador > atacante → el atacante es destruido;
     - fuerzas iguales → ambos destruidos;
     - bloqueador < atacante → el bloqueador es destruido y **la diferencia**
       se asigna como daño al Castillo defensor;
     - atacante sin bloquear → toda su fuerza daña el Castillo defensor.
     Cada punto de daño bota la primera carta del Castillo al Cementerio.
4. **Fase Final**: terminan los efectos "por el turno"; se resuelven los
   efectos "en la fase final"; el jugador activo **roba 1 carta**; si tiene
   más de 8 cartas en mano, descarta hasta 8.

## Jugar cartas y habilidades

Secuencia al jugar una carta: mostrarla → elegir objetivos → pagar coste
(Reserva → Oro Pagado) → **ventana de respuesta** (el rival puede responder
con habilidades o Talismanes de Anulación; una carta Anulada va al Cementerio
sin efecto) → si no fue anulada, se resuelve (Aliado a Defensa, Arma anexada,
Tótem a Apoyo, Talismán aplica y va al Cementerio).

Las habilidades siguen la misma secuencia (declarar → objetivos → costes →
respuesta → resolución). Tipos:
- **Disparadas**: ante eventos ("cuando entra en juego", "cuando hace daño").
- **Continuas**: activas mientras la carta esté en juego ("tus Aliados ganan
  1 de Fuerza", "jugar cartas cuesta un Oro adicional").

## Reglas de tiempo (dudas frecuentes)

- Aliados, Armas y Tótems solo se juegan en la propia Vigilia. Talismanes: en
  la propia Vigilia y en las Guerras de Talismanes. Habilidades: en la propia
  Vigilia y en las Guerras de Talismanes; las de Anulación, como respuesta.
- Solo un Oro por Vigilia y debe ser la primera carta jugada (efectos que
  buscan Oros son adicionales).
- **Disparos simultáneos**: el jugador activo ordena y resuelve primero sus
  habilidades; luego el oponente las suyas.
